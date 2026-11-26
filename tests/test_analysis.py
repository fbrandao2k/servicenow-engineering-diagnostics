from contextlib import redirect_stderr, redirect_stdout
import importlib.util
import io
import json
import logging
import os
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from engineering_diagnostics.analysis import (
    MAX_LOG_BYTES,
    AnalysisError,
    Assessment,
    analyze,
    make_result,
    numbered_lines,
)


AUTH_LOG = (
    "2026-11-26T12:00:00Z INFO sync started\n"
    "2026-11-26T12:00:01Z ERROR auth token refresh failed status=401 reason=invalid_grant\n"
    "\n"
    "2026-11-26T12:00:31Z WARN sync request timed out after 30s\n"
)
TIMEOUT_LOG = "2026-11-26T12:00:31Z WARN sync request timed out after 30s"
FIXTURE_ANSWER = {
    "category": "authentication",
    "summary": "The token refresh rejection preceded the timeout and is a likely contributor.",
    "evidence_ids": ["L2", "L4"],
    "missing_information": "The identity provider event for this refresh attempt.",
}


def fixture_llm(*, fail: bool = False):
    from crewai import BaseLLM

    class FixtureLLM(BaseLLM):
        def call(self, messages, tools=None, callbacks=None, available_functions=None, **kwargs):
            if fail:
                logging.error("Provider contained FAKE_SECRET and AUTH_LOG_SENTINEL")
                raise RuntimeError("Provider contained FAKE_SECRET and AUTH_LOG_SENTINEL")
            return "Final Answer: " + json.dumps(FIXTURE_ANSWER)

    return FixtureLLM(model="fixture/test")


class RulesAnalysisTests(unittest.TestCase):
    def test_cites_authentication_and_later_timeout_preserving_line_numbers(self):
        result = analyze(AUTH_LOG, mode="rules")
        self.assertEqual(result.assessment.category, "authentication")
        self.assertEqual(result.assessment.evidence_ids, ("L2", "L4"))
        self.assertIn("[L2] 2026-11-26T12:00:01Z", result.draft)
        self.assertIn("[L4] 2026-11-26T12:00:31Z", result.draft)

    def test_identifies_configuration_failure(self):
        result = analyze("ERROR unsupported schema: expected v2", mode="rules")
        self.assertEqual(result.assessment.category, "configuration")

    def test_abstains_on_timeout_only_and_on_conflicting_causes(self):
        for log in (TIMEOUT_LOG, AUTH_LOG + "ERROR configuration mismatch\n"):
            with self.subTest(log=log):
                result = analyze(log, mode="rules")
                self.assertEqual(result.assessment.category, "insufficient_evidence")
                self.assertIn("Request a complete log", result.draft)

    def test_rejects_unknown_or_duplicate_citations_and_unsupported_causes(self):
        lines = numbered_lines(AUTH_LOG)
        cases = (
            (("L404",), "invalid evidence references"),
            (("L2", "L2"), "invalid evidence references"),
            (("L4",), "do not contain a signal"),
        )
        for ids, expected_error in cases:
            with self.subTest(ids=ids), self.assertRaisesRegex(AnalysisError, expected_error):
                assessed = Assessment("authentication", "Likely authentication failure", ids, "More events")
                make_result("crew", assessed, lines, used_model=True)

    def test_input_limit_uses_utf8_bytes(self):
        with self.assertRaisesRegex(AnalysisError, "no larger than"):
            analyze("é" * MAX_LOG_BYTES, mode="rules")


@unittest.skipUnless(importlib.util.find_spec("crewai"), "install the CrewAI extra")
class CrewAnalysisTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        storage = cls.enterClassContext(TemporaryDirectory(prefix="diagnostics-crewai-tests-"))
        cls.enterClassContext(patch.dict(os.environ, {
            "CREWAI_DISABLE_TELEMETRY": "true",
            "CREWAI_STORAGE_DIR": storage,
        }))
        # In offline tests, CrewAI should behave as if nobody signed in to its
        # hosted platform, regardless of any credentials on this machine.
        token_store = cls.enterClassContext(patch("crewai_core.auth.token.TokenManager"))
        token_store.return_value.get_token.return_value = None

    def test_timeout_routes_to_abstention_without_calling_model(self):
        with patch("engineering_diagnostics.crew_flow.LLM") as model_factory:
            result = analyze(TIMEOUT_LOG, mode="crew", model="fixture/test")
        model_factory.assert_not_called()
        self.assertEqual(result.mode, "crew")
        self.assertEqual(result.assessment.category, "insufficient_evidence")
        self.assertFalse(result.used_model)

    def test_real_flow_and_crew_return_structured_output_from_fake_llm(self):
        with patch("engineering_diagnostics.crew_flow.LLM", return_value=fixture_llm()):
            result = analyze(AUTH_LOG, mode="crew", model="fixture/test")
        self.assertTrue(result.used_model)
        self.assertEqual(result.assessment.summary, FIXTURE_ANSWER["summary"])
        self.assertEqual(result.assessment.evidence_ids, ("L2", "L4"))

    def test_provider_error_does_not_leak_log_or_credential_markers(self):
        with (
            patch("engineering_diagnostics.crew_flow.LLM", return_value=fixture_llm(fail=True)),
            redirect_stdout(io.StringIO()) as stdout,
            redirect_stderr(io.StringIO()) as stderr,
            self.assertNoLogs(level=logging.DEBUG),
            self.assertRaisesRegex(AnalysisError, "Check the model, provider credentials") as raised,
        ):
            analyze(AUTH_LOG, mode="crew", model="fixture/test")

        diagnostic_output = stdout.getvalue() + stderr.getvalue() + str(raised.exception)
        self.assertNotIn("FAKE_SECRET", diagnostic_output)
        self.assertNotIn("AUTH_LOG_SENTINEL", diagnostic_output)

    def test_worker_runs_real_crew_flow_and_returns_draft_to_mock_servicenow(self):
        from engineering_diagnostics.__main__ import main

        request_id = "a" * 32
        api_base = "https://dev123456.service-now.com/api/x_sned_diagnostics/v1/engineering_diagnostics"
        received = []

        def respond(request, timeout):
            if request.get_method() == "GET":
                self.assertEqual(request.full_url, f"{api_base}/requests/{request_id}")
                result = {
                    "request_id": request_id,
                    "state": "queued",
                    "incident_number": "INC-DEMO",
                    "log_text": AUTH_LOG,
                }
            else:
                self.assertEqual(request.get_method(), "PUT")
                self.assertEqual(request.full_url, f"{api_base}/requests/{request_id}/analysis")
                analysis = json.loads(request.data)
                received.append(analysis)
                result = {
                    "request_id": request_id,
                    "state": "review_pending",
                    "analysis_id": analysis["analysis_id"],
                }
            return io.BytesIO(json.dumps({"result": result}).encode("utf-8"))

        env = {
            "SERVICENOW_API_BASE": api_base,
            "SERVICENOW_USERNAME": "demo.integration",
            "SERVICENOW_PASSWORD": "fictional-password",
        }
        with (
            patch.dict(os.environ, env),
            patch("engineering_diagnostics.crew_flow.LLM", return_value=fixture_llm()),
            patch("engineering_diagnostics.servicenow.build_opener") as build_opener,
            redirect_stdout(io.StringIO()) as stdout,
        ):
            build_opener.return_value.open.side_effect = respond
            self.assertEqual(main(["run-one", request_id, "--mode", "crew", "--model", "fixture/test"]), 0)

        self.assertEqual(len(received), 1)
        self.assertEqual(received[0]["mode"], "crew")
        self.assertIn(FIXTURE_ANSWER["summary"], received[0]["draft"])
        self.assertIn("review_pending", stdout.getvalue())


if __name__ == "__main__":
    unittest.main()
