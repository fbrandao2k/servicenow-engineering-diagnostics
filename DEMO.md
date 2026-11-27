# Demo and interview walkthrough

A fictional document sync reports a schema mismatch and then times out. The worker reads the log through a scoped ServiceNow API and uses CrewAI to produce a draft with source lines. A separate reviewer decides what to post to the incident journal.

## Two-minute walkthrough

1. Open [the synthetic schema mismatch log](fixtures/sync-schema-mismatch.txt). Point out `L2`, where the target expects v2 and the bundle uses v3, and `L4`, the later timeout. Confirming which connector and target configurations were active would help determine whether the mismatch caused the timeout.
2. Create and save a Diagnostic Request linked to a synthetic Incident. Attach the UTF-8 `.txt` fixture to the request and select **Request analysis**. Show **Queued** and copy the Diagnostic Request's `sys_id`.
3. Run the CrewAI command using the dedicated worker. Refresh the form and show **Review pending**, the analysis ID, and the draft. Open the Incident's Activity and verify that the draft has yet to be published.
4. Switch to the dedicated reviewer in your PDI. ServiceNow's **Impersonate user** control lets an administrator test the reviewer's effective browser permissions. Edit the draft to distinguish the observed mismatch from its possible role in the timeout. Save with **Update**, reopen the request, then select **Approve and post work note**.
5. Show **Posted** and **Reviewed by** on the request. In the linked Incident's Activity, find one work note with the request marker, the reviewer as author, and the saved edit. End impersonation when finished.

For variations, run the [token refresh fixture](fixtures/sync-token-refresh.txt) or the [timeout-only fixture](fixtures/timeout-only.txt) locally. The first has a `401 invalid_grant` before the timeout. For timeout-only, the Flow asks for more evidence without calling the model.

## Reproduce the local model run

Complete the [ServiceNow setup](servicenow/README.md) before running against a PDI. For the local analysis, use Python 3.12 and the `crew` extra. The demonstration used Qwen2.5-1.5B-Instruct in GGUF Q4_K_M, served by `llama.cpp` on loopback. In one terminal, launch `llama-server.exe` with your local model file. [llama.cpp server](https://github.com/ggml-org/llama.cpp/tree/master/tools/server) · [Qwen model files](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF)

```powershell
.\llama-server.exe -m 'C:\path\to\qwen2.5-1.5b-instruct-q4_k_m.gguf' `
  --host 127.0.0.1 --port 18761 --alias qwen2.5-1.5b-instruct
```

From the repository root, set up the worker in another terminal. The `openai/` prefix selects the API protocol. `OPENAI_BASE_URL` targets the local server. `local-demo` is a placeholder for the client library when the loopback server has no token configured. Use your local server's token if configured.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e '.[crew]'
$env:OPENAI_BASE_URL = 'http://127.0.0.1:18761/v1'
$env:OPENAI_API_KEY = 'local-demo'
$env:DIAGNOSTICS_MODEL = 'openai/qwen2.5-1.5b-instruct'
Invoke-RestMethod -Uri "$env:OPENAI_BASE_URL/models" | Select-Object -ExpandProperty data
.\.venv\Scripts\engineering-diagnostics.exe analyze fixtures/sync-schema-mismatch.txt --mode rules
.\.venv\Scripts\engineering-diagnostics.exe analyze fixtures/sync-schema-mismatch.txt --mode crew
.\.venv\Scripts\engineering-diagnostics.exe analyze fixtures/timeout-only.txt --mode crew
```

For the PDI run, replace the example instance, app scope, and request ID. Use the dedicated worker login. The interactive terminal prompts for its password.

```powershell
$env:SERVICENOW_API_BASE = 'https://dev123456.service-now.com/api/x_sned_diagnostics/v1/engineering_diagnostics'
$env:SERVICENOW_USERNAME = 'diagnostics.worker'
.\.venv\Scripts\engineering-diagnostics.exe run-one 'REPLACE_WITH_REQUEST_SYS_ID' --mode crew
```

## Explain the design

| Interview question | Points to cover |
| --- | --- |
| What does the model add? | The rules baseline identifies known signals and produces a fixed assessment. CrewAI routes on the same signals, then the agent writes a tentative explanation and asks for missing evidence. Runbook checks stay deterministic. Compare the two modes using labeled fixtures before claiming a quality or time benefit. |
| What makes the output reviewable? | Python numbers log lines before inference. The model returns a typed category, summary, evidence IDs, and missing information. Code rejects unknown or duplicate citations and requires a supported cause signal for a cause classification. The reviewer still checks whether the summary follows from the log. |
| Who can take each action? | The analyst queues their saved request. The worker authenticates to two scoped REST routes to read the queued attachment and submit a draft. The reviewer edits and publishes using the native form and the linked incident's work-note permissions. |
| What happens on replay or failure? | A repeated submission with the same analysis ID preserves the saved draft and reviewer edits. Approval claims the request using its state and revision before appending a work note. An interrupted publish can stay in **Posting** for reconciliation using the journal marker. See the [ServiceNow recovery notes](servicenow/README.md#interrupted-publication). |
| What would you validate next? | Use labeled authentication, configuration, ambiguous, and injected-text cases to compare both modes. Measure category accuracy, evidence support, abstention on ambiguous cases, and latency. Exercise publication races and interrupted writes on a PDI. |

## Verified sandbox run

The first run exercised the ServiceNow integration using an administrator session. A second run used the schema mismatch fixture, a dedicated machine account, and a separate reviewer. The administrator handled incident intake and queuing for that run.

| Identity | Observed result |
| --- | --- |
| Worker with the scoped `.worker` role and **Web service access only** | Fetched the queued attachment via the scoped GET (HTTP 200) and submitted the CrewAI draft through PUT. Direct Table API access to the diagnostic record was denied (403). Direct Incident GET and work-note PATCH were blocked (404 on the known Incident). The journal was empty after draft submission. |
| Reviewer with the scoped `.reviewer` role and `itil` | Edited and saved the draft using the native form, then approved it. ServiceNow recorded **Posted**, named the reviewer, and appended one work note with the edited text under the reviewer identity. A request to the worker GET in the reviewer’s browser session was denied by the API-level ACL. |

This run used a local Qwen model and a synthetic text attachment. For the ServiceNow roles and API contract, see the [PDI setup and smoke test](servicenow/README.md#pdi-smoke-test).

## Practice for interviews

- **Thirty-second explanation.** “I built a ServiceNow diagnostic app and a Python CrewAI worker for fictional engineering sync failures. The worker reads one queued log and returns a draft with numbered evidence. A separate reviewer checks the evidence and decides what to publish. I verified both accounts on a live developer instance and checked the incident journal before and after approval.”
- **ServiceNow.** Trace a request from the scoped table and Scripted REST API to the native UI action and the Incident journal. Explain how web-service authentication, the app's API ACL, and the Incident's work-note ACL affect different steps. Rehearse showing the two account boundaries in the [PDI smoke test](servicenow/README.md#pdi-smoke-test).
- **CrewAI.** Trace the Flow from evidence extraction and routing through the structured agent response and validation. Run both modes on the schema mismatch fixture, then run Crew mode on timeout-only. Be ready to show which route calls the model and why. [CrewAI Flow source](src/engineering_diagnostics/crew_flow.py)
- **Failure and evaluation.** Explain how the analysis ID handles a retried PUT and how the journal marker helps reconcile interrupted approval. Show the exact log lines the agent cited and explain why a reviewer softened its causal claim. Use labeled cases and expected evidence to measure model quality before claiming accuracy or time savings.
