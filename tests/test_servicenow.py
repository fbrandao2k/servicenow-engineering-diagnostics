"""Worker contract tests with a synthetic ServiceNow response."""

from contextlib import redirect_stdout
import io
import json
import os
from unittest import TestCase
from unittest.mock import patch

from engineering_diagnostics.__main__ import main
from engineering_diagnostics.servicenow import ServiceNowClient, ServiceNowError


REQUEST_ID = "a" * 32
API_BASE = "https://dev123456.service-now.com/api/x_sned_diagnostics/v1/engineering_diagnostics"
ENV = {
    "SERVICENOW_API_BASE": API_BASE,
    "SERVICENOW_USERNAME": "demo.integration",
    "SERVICENOW_PASSWORD": "fictional-password",
}


class ServiceNowWorkerTests(TestCase):
    def test_worker_returns_draft_once_and_leaves_it_for_review(self):
        current_state = "queued"
        written = []

        def open_response(request, timeout):
            nonlocal current_state
            self.assertTrue(request.get_header("Authorization").startswith("Basic "))
            if request.get_method() == "GET":
                self.assertEqual(request.full_url, f"{API_BASE}/requests/{REQUEST_ID}")
                result = {
                    "request_id": REQUEST_ID,
                    "state": current_state,
                    "incident_number": "INC-DEMO",
                }
                if current_state == "queued":
                    result["log_text"] = "ERROR auth token refresh failed reason=invalid_grant\nERROR sync timed out"
            else:
                self.assertEqual(request.get_method(), "PUT")
                self.assertEqual(request.full_url, f"{API_BASE}/requests/{REQUEST_ID}/analysis")
                draft = json.loads(request.data)
                self.assertEqual(set(draft), {"analysis_id", "mode", "draft"})
                written.append(draft)
                current_state = "review_pending"
                result = {"request_id": REQUEST_ID, "state": current_state, "analysis_id": draft["analysis_id"]}
            return io.BytesIO(json.dumps({"result": result}).encode())

        with (
            patch.dict(os.environ, ENV),
            patch("engineering_diagnostics.servicenow.build_opener") as build_opener,
            redirect_stdout(io.StringIO()) as output,
        ):
            build_opener.return_value.open.side_effect = open_response
            self.assertEqual(main(["run-one", REQUEST_ID]), 0)
            self.assertEqual(main(["run-one", REQUEST_ID]), 0)

        self.assertEqual(len(written), 1)
        self.assertEqual(written[0]["mode"], "rules")
        self.assertIn("[L1]", written[0]["draft"])
        self.assertIn("already review_pending", output.getvalue())

    def test_client_rejects_a_non_pdi_host(self):
        with self.assertRaises(ServiceNowError):
            ServiceNowClient(API_BASE.replace("dev123456", "example-company"), "demo", "demo")
