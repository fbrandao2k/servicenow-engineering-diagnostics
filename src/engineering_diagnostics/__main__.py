"""Run local log triage or process one queued Diagnostic Request on a PDI."""

from __future__ import annotations

import argparse
import getpass
import os
import sys
from pathlib import Path
from uuid import uuid4

from .analysis import AnalysisError, analyze
from .servicenow import ServiceNowClient, ServiceNowError


def _add_analysis_options(command: argparse.ArgumentParser) -> None:
    command.add_argument("--mode", choices=("rules", "crew"), default="rules")
    command.add_argument("--model", default=os.environ.get("DIAGNOSTICS_MODEL"))


def _run_one(args: argparse.Namespace) -> None:
    base = os.environ.get("SERVICENOW_API_BASE")
    username = os.environ.get("SERVICENOW_USERNAME")
    if not base or not username:
        raise ServiceNowError("Set SERVICENOW_API_BASE and SERVICENOW_USERNAME first.")
    password = os.environ.get("SERVICENOW_PASSWORD")
    if not password and sys.stdin.isatty():
        password = getpass.getpass(f"PDI integration password for {username}: ")
    if not password:
        raise ServiceNowError("Set SERVICENOW_PASSWORD for non-interactive runs.")
    client = ServiceNowClient(base, username, password)
    request = client.get_request(args.request_id)
    if request.state in ("review_pending", "posted", "rejected"):
        print(f"{request.incident_number}: request is already {request.state}.")
        return
    if request.state != "queued" or request.log_text is None:
        raise ServiceNowError("Use Request analysis on the Diagnostic Request before running the worker.")

    result = analyze(request.log_text, mode=args.mode, model=args.model)
    analysis_id = uuid4().hex
    state = client.put_analysis(request.request_id, analysis_id, result.draft, result.mode)
    print(f"{request.incident_number}: saved {result.mode} analysis {analysis_id} ({state}).")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    local = commands.add_parser("analyze", help="Analyze a synthetic log locally.")
    local.add_argument("log", type=Path)
    _add_analysis_options(local)
    service_now = commands.add_parser("run-one", help="Process one queued ServiceNow request.")
    service_now.add_argument("request_id", help="ServiceNow Diagnostic Request sys_id.")
    _add_analysis_options(service_now)
    args = parser.parse_args(argv)

    try:
        if args.command == "analyze":
            with args.log.open("rb") as log:
                content = log.read(24 * 1024 + 1)
            if len(content) > 24 * 1024:
                raise AnalysisError("Use a log of at most 24 KiB.")
            result = analyze(content.decode("utf-8-sig"), mode=args.mode, model=args.model)
            print(result.draft)
        else:
            _run_one(args)
    except (AnalysisError, ServiceNowError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    except (OSError, UnicodeError):
        print("error: Could not read the log as UTF-8 text.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
