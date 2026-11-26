"""Minimal client for the scoped ServiceNow developer-instance API."""

from __future__ import annotations

import base64
import json
import re
from dataclasses import dataclass
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


class ServiceNowError(RuntimeError):
    """A configuration, transport, or response error safe to print in the CLI."""


class _RejectRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


@dataclass(frozen=True)
class DiagnosticRequest:
    request_id: str
    incident_number: str
    state: str
    log_text: str | None


def _pdi_api_base(value: str) -> str:
    try:
        parts = urlsplit(value)
        host = parts.hostname or ""
    except ValueError as exc:
        raise ServiceNowError("Invalid ServiceNow API base URL.") from exc
    if (
        parts.scheme != "https"
        or parts.netloc != host
        or not re.fullmatch(r"dev[0-9]+\.service-now\.com", host)
        or not re.fullmatch(r"/api/[a-z0-9_]+/v1/engineering_diagnostics/?", parts.path)
        or parts.query
        or parts.fragment
    ):
        raise ServiceNowError(
            "Use the HTTPS Personal Developer Instance API base URL from the setup guide."
        )
    return value.rstrip("/")


def _request_path(request_id: str) -> str:
    if not re.fullmatch(r"[0-9a-f]{32}", request_id):
        raise ServiceNowError("A diagnostic request sys_id must be 32 lowercase hex characters.")
    return f"/requests/{request_id}"


class ServiceNowClient:
    def __init__(self, api_base: str, username: str, password: str) -> None:
        self._base = _pdi_api_base(api_base)
        if not username or not password or ":" in username:
            raise ServiceNowError("Provide the dedicated PDI integration user's credentials.")
        self._authorization = "Basic " + base64.b64encode(
            f"{username}:{password}".encode("utf-8")
        ).decode("ascii")
        self._opener = build_opener(_RejectRedirects())

    def _call(self, method: str, path: str, payload: dict | None = None) -> dict:
        headers = {"Accept": "application/json", "Authorization": self._authorization}
        body = None
        if payload is not None:
            headers["Content-Type"] = "application/json"
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        request = Request(self._base + path, data=body, headers=headers, method=method)
        try:
            with self._opener.open(request, timeout=30) as response:
                raw = response.read(196_609)
        except HTTPError as exc:
            status = exc.code
            exc.close()
            hints = {
                401: "Check the integration user's PDI credentials.",
                403: "Check the app's integration role and REST access.",
                404: "Check the API base, request sys_id, and log attachment.",
                409: "Refresh the Diagnostic Request in ServiceNow to check its current state.",
                413: "Use the small synthetic fixture from the repository.",
                422: "Check that the request has one readable UTF-8 .txt attachment of at most 24 KiB.",
            }
            raise ServiceNowError(f"ServiceNow returned HTTP {status}. {hints.get(status, '')}".strip()) from None
        except (URLError, TimeoutError, OSError):
            raise ServiceNowError("Could not reach the PDI API. Check whether the instance is awake.") from None
        if len(raw) > 196_608:
            raise ServiceNowError("The PDI returned an unexpectedly large response.")
        try:
            result = json.loads(raw)["result"]
        except (UnicodeError, ValueError, KeyError, TypeError):
            raise ServiceNowError("The PDI did not return the expected JSON result.") from None
        if not isinstance(result, dict):
            raise ServiceNowError("The PDI did not return the expected JSON result.")
        return result

    def get_request(self, request_id: str) -> DiagnosticRequest:
        result = self._call("GET", _request_path(request_id))
        state = result.get("state")
        incident_number = result.get("incident_number")
        log_text = result.get("log_text")
        if (
            result.get("request_id") != request_id
            or not isinstance(incident_number, str)
            or not incident_number
            or state not in ("draft", "queued", "review_pending", "posted", "rejected")
            or (state == "queued" and (not isinstance(log_text, str) or not log_text.strip()))
        ):
            raise ServiceNowError("The PDI returned an invalid Diagnostic Request.")
        return DiagnosticRequest(request_id, incident_number, state, log_text if state == "queued" else None)

    def put_analysis(self, request_id: str, analysis_id: str, draft: str, mode: str) -> str:
        result = self._call(
            "PUT",
            _request_path(request_id) + "/analysis",
            {"analysis_id": analysis_id, "draft": draft, "mode": mode},
        )
        state = result.get("state")
        if (
            result.get("request_id") != request_id
            or result.get("analysis_id") != analysis_id
            or state not in ("review_pending", "posting", "posted", "rejected")
        ):
            raise ServiceNowError("The PDI returned an invalid analysis acknowledgment.")
        return state
