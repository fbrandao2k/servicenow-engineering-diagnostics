"""Evidence and draft generation shared by the rules and CrewAI paths."""

import os
import re
from dataclasses import dataclass
from typing import Literal


Mode = Literal["rules", "crew"]
Category = Literal["authentication", "configuration", "insufficient_evidence"]
MAX_LOG_BYTES = 24_576
MAX_EVIDENCE_LINES = 4
MAX_EVIDENCE_LINE_LENGTH = 320


class AnalysisError(ValueError):
    """An analysis could not be produced safely."""


@dataclass(frozen=True)
class EvidenceLine:
    id: str
    text: str


@dataclass(frozen=True)
class Runbook:
    pattern: re.Pattern[str]
    summary: str
    next_checks: tuple[str, ...]
    missing_information: str


RUNBOOKS: dict[Category, Runbook] = {
    "authentication": Runbook(
        pattern=re.compile(
            r"\b(?:token[ -]refresh(?:\s+(?:request|attempt))?\s+failed|"
            r"failed to refresh (?:the )?token|invalid_grant|invalid_client|"
            r"(?:auth|authentication|oauth)\b[^\r\n]{0,80}\b(?:status=|http\s+)401)\b",
            re.IGNORECASE,
        ),
        summary="Authentication failure is a likely contributor to the sync failure.",
        next_checks=(
            "Check the sync connector's configured identity and token refresh status.",
            "Compare the authentication failure with the first sync error by timestamp.",
        ),
        missing_information="The identity provider's error details for the same attempt.",
    ),
    "configuration": Runbook(
        pattern=re.compile(
            r"\b(?:config(?:uration)? mismatch|unsupported schema|schema mismatch)\b",
            re.IGNORECASE,
        ),
        summary="A configuration mismatch is a likely contributor to the sync failure.",
        next_checks=(
            "Compare the connector's configured schema with the target's supported schema.",
            "Check which configuration revision was active on the failing attempt.",
        ),
        missing_information="The connector and target configuration revisions for this run.",
    ),
}

TIMEOUT_PATTERN = re.compile(r"\b(?:time[ -]?out|timed out)\b", re.IGNORECASE)


@dataclass(frozen=True)
class Assessment:
    category: Category
    summary: str
    evidence_ids: tuple[str, ...]
    missing_information: str


@dataclass(frozen=True)
class AnalysisResult:
    mode: Mode
    assessment: Assessment
    evidence: tuple[EvidenceLine, ...]
    next_checks: tuple[str, ...]
    used_model: bool

    @property
    def draft(self) -> str:
        evidence = "\n".join(
            f"- [{line.id}] {line.text[:MAX_EVIDENCE_LINE_LENGTH]}"
            + ("…" if len(line.text) > MAX_EVIDENCE_LINE_LENGTH else "")
            for line in self.evidence
        ) or "- No relevant lines identified."
        next_checks = "\n".join(f"- {check}" for check in self.next_checks)
        source = {"rules": "rules baseline", "crew": "CrewAI Flow"}[self.mode]
        if self.mode == "crew" and not self.used_model:
            source += ", evidence check only"
        status = self.assessment.category.replace("_", " ").capitalize()
        return (
            f"Engineering diagnostics draft ({source})\n"
            f"Triage: {status}\n{self.assessment.summary}\n\n"
            f"Evidence\n{evidence}\n\n"
            f"Suggested next checks\n{next_checks}\n\n"
            f"Missing information\n{self.assessment.missing_information}"
        )


def numbered_lines(log_text: str) -> tuple[EvidenceLine, ...]:
    if len(log_text.encode("utf-8")) > MAX_LOG_BYTES:
        raise AnalysisError(f"Choose a synthetic log no larger than {MAX_LOG_BYTES} bytes.")
    return tuple(
        EvidenceLine(f"L{number}", line.strip())
        for number, line in enumerate(log_text.splitlines(), start=1)
        if line.strip()
    )


def cause_signals(lines: tuple[EvidenceLine, ...]) -> dict[Category, tuple[str, ...]]:
    signals = {}
    for category, runbook in RUNBOOKS.items():
        ids = tuple(line.id for line in lines if runbook.pattern.search(line.text))
        if ids:
            signals[category] = ids
    return signals


def insufficient_evidence(lines: tuple[EvidenceLine, ...]) -> Assessment:
    relevant = tuple(
        line.id for line in lines
        if TIMEOUT_PATTERN.search(line.text)
        or any(runbook.pattern.search(line.text) for runbook in RUNBOOKS.values())
    )
    return Assessment(
        category="insufficient_evidence",
        summary="The available log does not isolate a likely cause of the sync failure.",
        evidence_ids=relevant[:MAX_EVIDENCE_LINES],
        missing_information="Connector and target events for the failing attempt, including events before the first error.",
    )


def rules_assessment(lines: tuple[EvidenceLine, ...]) -> Assessment:
    signals = cause_signals(lines)
    if len(signals) != 1:
        return insufficient_evidence(lines)

    category, signal_ids = next(iter(signals.items()))
    timeouts = (line.id for line in lines if TIMEOUT_PATTERN.search(line.text))
    evidence_ids = tuple(dict.fromkeys((*signal_ids, *timeouts)))[:MAX_EVIDENCE_LINES]
    runbook = RUNBOOKS[category]
    return Assessment(category, runbook.summary, evidence_ids, runbook.missing_information)


def make_result(
    mode: Mode,
    assessment: Assessment,
    lines: tuple[EvidenceLine, ...],
    *,
    used_model: bool,
) -> AnalysisResult:
    ids = assessment.evidence_ids
    available_ids = {line.id for line in lines}
    if len(ids) > MAX_EVIDENCE_LINES or len(set(ids)) != len(ids) or set(ids) - available_ids:
        raise AnalysisError("The analysis contains invalid evidence references.")

    category = assessment.category
    if category == "insufficient_evidence":
        next_checks = ("Request a complete log for the same attempt and correlate events by timestamp.",)
    else:
        supporting_ids = cause_signals(lines).get(category, ())
        if not set(ids).intersection(supporting_ids):
            raise AnalysisError("The cited lines do not contain a signal for the proposed cause.")
        next_checks = RUNBOOKS[category].next_checks

    cited = set(ids)
    evidence = tuple(line for line in lines if line.id in cited)
    return AnalysisResult(mode, assessment, evidence, next_checks, used_model)


def analyze(log_text: str, *, mode: str, model: str | None = None) -> AnalysisResult:
    """Analyze a synthetic engineering document-sync log and return a draft."""
    lines = numbered_lines(log_text)
    if mode == "rules":
        return make_result("rules", rules_assessment(lines), lines, used_model=False)
    if mode != "crew":
        raise AnalysisError("Analysis mode must be 'rules' or 'crew'.")
    if not model or not model.strip():
        raise AnalysisError("Configure an LLM model for CrewAI mode.")

    os.environ.setdefault("CREWAI_DISABLE_TELEMETRY", "true")
    try:
        from .crew_flow import run_crew_flow
    except ModuleNotFoundError:
        raise AnalysisError("Install the project's CrewAI extra to use crew mode.") from None
    except OSError:
        raise AnalysisError("CrewAI could not initialize its local configuration or storage.") from None
    return run_crew_flow(lines, model.strip())
