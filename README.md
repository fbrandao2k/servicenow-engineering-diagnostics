# Engineering Support Diagnostic Assistant

A scoped ServiceNow application and Python worker for triaging fictional engineering document-sync incidents. The worker returns a draft with numbered log evidence, a tentative cause and suggested next checks. The reviewer can edit the draft in ServiceNow before posting it as a work note.

See the [demo and interview walkthrough](DEMO.md) for the two-account setup, recorded sandbox results, and a local CrewAI model run.

## Try it in two minutes

You don't need a ServiceNow account or an API key for this. The default `rules` mode reads a log file and prints the draft locally. It needs Python 3.12 or 3.13 and installs no other packages.

Windows (PowerShell), from the repository root:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e .
.\.venv\Scripts\engineering-diagnostics.exe analyze fixtures/sync-token-refresh.txt
.\.venv\Scripts\engineering-diagnostics.exe analyze fixtures/timeout-only.txt
```

macOS or Linux:

```bash
python3 -m venv .venv
.venv/bin/pip install -e .
.venv/bin/engineering-diagnostics analyze fixtures/sync-token-refresh.txt
.venv/bin/engineering-diagnostics analyze fixtures/timeout-only.txt
```

The first fixture should cite the failed token refresh (`L2`) upstream of the sync timeout (`L4`). The second should report insufficient evidence. Both logs are generated from scratch for this demo. The first one prints:

```text
Engineering diagnostics draft (rules baseline)
Triage: Authentication
Authentication failure is a likely contributor to the sync failure.

Evidence
- [L2] 2026-11-26T12:00:01Z ERROR auth token refresh failed status=401 reason=invalid_grant
- [L4] 2026-11-26T12:00:32Z ERROR sync job=demo-42 request timed out after 30s
...
```

## How it works

```mermaid
flowchart LR
    A[Demo incident and attached log] --> B[ServiceNow Diagnostic Request]
    B -->|GET queued request| C[Python worker]
    C --> D[CrewAI Flow and evidence checks]
    D -->|PUT validated draft| B
    B --> E[Reviewer edits and approves]
    E --> F[Incident work note]
```

## Run it with a model

For a model-backed run, install the extra for your provider. This example uses Gemini with `GEMINI_API_KEY` available in the terminal environment.

```powershell
.\.venv\Scripts\python.exe -m pip install -e '.[gemini]'
$env:DIAGNOSTICS_MODEL = 'gemini/gemini-3.5-flash-lite'
.\.venv\Scripts\engineering-diagnostics.exe analyze fixtures/sync-token-refresh.txt --mode crew
```

Use a provider model available to your account, and supply its key through your local environment. The `crew` extra supports the native OpenAI provider with `OPENAI_API_KEY`. The `ollama` extra supports a locally running Ollama server and a provider-prefixed model such as `ollama/llama3.2` after pulling it. Hosted model runs send the synthetic log to the provider. [CrewAI model settings](https://docs.crewai.com/en/concepts/llms)

## Run one incident in ServiceNow

1. Sign in to the [ServiceNow Developer portal](https://developer.servicenow.com/), select **Request Instance** and wait for your personal developer instance (PDI) to be ready. Open it with the admin role. [ServiceNow PDI guide](https://developer.servicenow.com/print_page.do?category=developer-program&identifier=accessing-your-pdi&module=guide&release=australia)
2. Install the [scoped application](servicenow/README.md) into the PDI, create the demo incident and integration user, and attach `fixtures/sync-token-refresh.txt` to a Diagnostic Request. Use **Request analysis** to queue it. Copy the Diagnostic Request's `sys_id`.
3. Run the worker with the base URL printed in the app setup guide and the integration username. It prompts for that user's password in an interactive terminal.

   ```powershell
   $env:SERVICENOW_API_BASE = 'https://dev123456.service-now.com/api/x_sned_diagnostics/v1/engineering_diagnostics'
   $env:SERVICENOW_USERNAME = 'diagnostics.integration'
   .\.venv\Scripts\engineering-diagnostics.exe run-one <request_sys_id> --mode crew
   ```

   Replace the instance, app scope and request ID with your own values. Use `--mode rules` to exercise the PDI workflow without a model.

4. Refresh the Diagnostic Request and check the evidence. Save any edits before approving the draft. Verify the incident activity shows the approved work note once. You can also reject the draft and close the request.

## Tests

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

The tests exercise the rule-based branch, evidence validation, and the Python worker's ServiceNow contract. With the CrewAI extra installed, an offline test model exercises CrewAI orchestration and structured output. The tests use no ServiceNow connection or hosted model.
