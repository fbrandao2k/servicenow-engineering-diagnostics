# ServiceNow Personal Developer Instance setup

This scoped app owns the Diagnostic Request form and the approval that posts a work note to a linked Incident. The Python worker reads a saved synthetic attachment and returns a draft via two authenticated REST routes. Use synthetic incidents and logs in your own [ServiceNow Personal Developer Instance](https://www.servicenow.com/docs/r/application-development/get-dev-instance.html).

## Build and install

1. Use Node.js 22.22 or newer. In this directory run `npm ci`, then `npm test`. The tests run the actual Script Include and REST scripts with mocked ServiceNow APIs.
2. Find your PDI's company code in its `sn_appauthor.all_company_keys` system property. The source uses `x_sned_diagnostics`. If that prefix is unavailable, run `npm run configure:scope -- x_yourcode_diag` before the first install, substituting your own valid company code and staying within 18 characters. Save the new API base path printed by the helper. [ServiceNow SDK setup and scope rules](https://servicenow.github.io/sdk/getting-started)
3. Run `npm run build`. Authenticate interactively with `npx now-sdk auth --add https://<your-pdi>.service-now.com --alias diagnostics-pdi`, then run `npm run deploy -- --auth diagnostics-pdi`. On Windows PowerShell, use `npm.cmd` and `npx.cmd` if script execution policies block `.ps1` shims. Confirm that the app and two version-1 resources appear in ServiceNow Studio. [ServiceNow SDK build and install](https://servicenow.github.io/sdk/cli)
4. Create separate synthetic test users under **User Administration > Users**. Use your actual configured scope in the role names.

   | User | Roles and access |
   |---|---|
   | Analyst | `<scope>.analyst` plus permission to read the synthetic Incident. Can create a Diagnostic Request, attach a log and queue their own draft. |
   | Reviewer | `<scope>.reviewer` plus permission to read and write the synthetic Incident's work notes. Can edit a submitted draft in the Diagnostic Request and approve or reject it. |
   | Worker | `<scope>.worker` only, apart from the instance's default internal role. Make this user **Web service access only**. This role is used for the scoped REST API and gives no Diagnostic Request or Incident approval permission. |

   For the analyst and reviewer demo accounts, `itil` is the usual Incident access on a PDI. Grant and test Incident access according to the instance's existing policy. If the platform requests cross-scope access, approve the scoped app's requested **Read** and **Write** privileges for Global `incident` only. The platform still enforces the Incident table's application access and the reviewer's record and `work_notes` ACLs. [ServiceNow cross-scope privileges](https://www.servicenow.com/docs/r/application-development/c_CrossScopePrivilegeRecord.html)

## Run the demo

1. Create a synthetic Incident. As the analyst, open `https://<your-pdi>.service-now.com/<scope>_request_list.do` in the classic interface, choose **New**, add a short description, select the Incident and save.
2. Attach one UTF-8 `.txt` fixture to the **Diagnostic Request** using the paperclip. The maximum size is 24 KiB. Click **Request analysis** and copy that request's `sys_id` from the form URL. The action records the selected attachment ID and Incident number.
3. Set the worker's `SERVICENOW_API_BASE` to `https://<your-pdi>.service-now.com/api/<scope>/v1/engineering_diagnostics`. Follow the root README to run the Python worker once for the request and use the restricted worker account when prompted for credentials.
4. As the reviewer, reload the Diagnostic Request. **Review pending** shows the draft, analysis ID and mode. Save any edits before using **Approve and post work note**. The action appends one internal work note to the linked Incident and records the reviewer and posting time. **Reject draft** closes the request with no Incident write.

## API contract

See [OpenAPI specification](openapi.json) for request and response schemas. Success responses use ServiceNow's standard `result` envelope. The Scripted REST API expects an authenticated worker role and accepts JSON.

| Route | Behavior |
|---|---|
| `GET /requests/{sys_id}` | In `queued`, returns `request_id`, `incident_number`, `state`, and `log_text`. In `review_pending`, `posted`, or `rejected`, returns the same fields except `log_text`. `draft` and `posting` return `409`. A missing or unreadable queued attachment returns `422`. |
| `PUT /requests/{sys_id}/analysis` | Accepts `analysis_id`, `draft` and `mode` (`rules` or `crew`). A queued request moves to `review_pending`, and the result contains `request_id`, `state`, and `analysis_id`. Retry the same `analysis_id` to retrieve the current receipt, including `posting` if approval is underway. A repeat preserves reviewer edits and terminal states. A new ID after submission returns `409`. |

The draft limit is 3,500 UTF-16 code units and the body must contain exactly the three documented keys. Missing or unsupported credentials are handled by ServiceNow before the script runs. A client should treat `409` as a state conflict and stop that run.

## PDI smoke test

The local unit tests validate the scripts in a simulated runtime. Verify the compiled app on your PDI with the following checks.

- Anonymous or analyst/reviewer credentials cannot access the two worker endpoints. The worker account cannot open or edit the Diagnostic Request form, use the direct Table API for this table, or add Incident work notes.
- Without an attachment, the analyst cannot queue a draft. A saved request with one valid `.txt` attachment can be queued and read by the worker. The response contains the actual attachment text once in the `result` envelope.
- A valid `PUT` moves the request to **Review pending** and leaves the Incident untouched. Sending the same analysis ID twice leaves one draft. Sending a different analysis ID returns `409`.
- A reviewer can save an edit. Replaying the worker submission leaves that edit in place. Approval posts the saved text with one `[Engineering Diagnostics <request-id>]` marker. Repeating approval, including from a stale second tab, adds no second entry.
- Repeating the demo with **Reject draft** leaves the Incident journal unchanged. Follow-up `GET`s for approved or rejected requests contain an outcome but no log text.

## Interrupted publication

Approval uses a conditional state-and-revision update to claim the request before appending the Incident work note. If the Incident write or the final status update fails, the workflow can remain in **Posting** and blocks reapproval. Inspect the Incident activity for `[Engineering Diagnostics <request-id>]` and the PDI system logs. If the marker exists, reconcile the status without appending a second note. If it is absent, confirm the failed transaction finished and the cause was fixed before retrying through a fresh request. The local tests cover the state guards, but the behavior of GlideRecord and the journal write across platform transactions needs the PDI smoke test.
