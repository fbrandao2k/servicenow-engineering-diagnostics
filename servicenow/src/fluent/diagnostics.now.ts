import { Acl, ChoiceColumn, DateTimeColumn, Form, ReferenceColumn, RestApi, Role, ScriptInclude, StringColumn, Table, UiAction, default_view } from '@servicenow/sdk/core';

const analyst = Role({ $id: Now.ID['diagnostics_analyst'], name: 'x_sned_diagnostics.analyst' });
const reviewer = Role({ $id: Now.ID['diagnostics_reviewer'], name: 'x_sned_diagnostics.reviewer' });
const worker = Role({ $id: Now.ID['diagnostics_worker'], name: 'x_sned_diagnostics.worker' });

export const x_sned_diagnostics_request = Table({
    name: 'x_sned_diagnostics_request',
    label: 'Diagnostic Request',
    display: 'short_description',
    allowWebServiceAccess: false,
    schema: {
        short_description: StringColumn({ label: 'Short description', maxLength: 160, mandatory: true }),
        incident: ReferenceColumn({ label: 'Incident', referenceTable: 'incident', mandatory: true }),
        state: ChoiceColumn({
            label: 'State',
            default: 'draft',
            choices: {
                draft: 'Draft', queued: 'Queued', review_pending: 'Review pending',
                posting: 'Posting', posted: 'Posted', rejected: 'Rejected',
            },
        }),
        incident_number: StringColumn({ label: 'Incident number', maxLength: 40 }),
        attachment_id: StringColumn({ label: 'Queued attachment ID', maxLength: 32 }),
        analysis_id: StringColumn({ label: 'Analysis ID', maxLength: 128 }),
        mode: StringColumn({ label: 'Analysis mode', maxLength: 16 }),
        draft_note: StringColumn({ label: 'Draft work note', maxLength: 3500 }),
        claim_id: StringColumn({ label: 'Publication claim', maxLength: 32 }),
        reviewed_by: ReferenceColumn({ label: 'Reviewed by', referenceTable: 'sys_user' }),
        posted_at: DateTimeColumn({ label: 'Posted at' }),
    },
});

const requestTable = 'x_sned_diagnostics_request';

Acl({
    $id: Now.ID['request_create'], type: 'record', operation: 'create', table: requestTable,
    roles: [analyst], adminOverrides: false,
});
Acl({
    $id: Now.ID['request_read'], type: 'record', operation: 'read', table: requestTable,
    roles: [analyst, reviewer], adminOverrides: false,
    script: "answer = current.isNewRecord() || gs.hasRole('x_sned_diagnostics.reviewer') || current.getValue('sys_created_by') === gs.getUserName();",
});
Acl({
    $id: Now.ID['request_write'], type: 'record', operation: 'write', table: requestTable,
    roles: [analyst, reviewer], adminOverrides: false,
    script: `answer = (gs.hasRole('x_sned_diagnostics.analyst') &&
        (current.isNewRecord() || (current.getValue('state') === 'draft' && current.getValue('sys_created_by') === gs.getUserName()))) ||
        (gs.hasRole('x_sned_diagnostics.reviewer') && current.getValue('state') === 'review_pending');`,
});
Acl({
    $id: Now.ID['request_delete'], type: 'record', operation: 'delete', table: requestTable,
    adminOverrides: false, script: 'answer = false;',
});
Acl({
    $id: Now.ID['request_field_write_default'], type: 'record', operation: 'write', table: requestTable, field: '*',
    adminOverrides: false, script: 'answer = false;',
});
Acl({
    $id: Now.ID['request_field_create_default'], type: 'record', operation: 'create', table: requestTable, field: '*',
    adminOverrides: false, script: 'answer = false;',
});
Acl({
    $id: Now.ID['request_summary_create'], type: 'record', operation: 'create', table: requestTable, field: 'short_description',
    roles: [analyst], adminOverrides: false,
});
Acl({
    $id: Now.ID['request_incident_create'], type: 'record', operation: 'create', table: requestTable, field: 'incident',
    roles: [analyst], adminOverrides: false,
});
Acl({
    $id: Now.ID['request_summary_write'], type: 'record', operation: 'write', table: requestTable, field: 'short_description',
    roles: [analyst], adminOverrides: false, script: "answer = current.isNewRecord() || current.getValue('state') === 'draft';",
});
Acl({
    $id: Now.ID['request_incident_write'], type: 'record', operation: 'write', table: requestTable, field: 'incident',
    roles: [analyst], adminOverrides: false, script: "answer = current.isNewRecord() || current.getValue('state') === 'draft';",
});
Acl({
    $id: Now.ID['request_draft_write'], type: 'record', operation: 'write', table: requestTable, field: 'draft_note',
    roles: [reviewer], adminOverrides: false, script: "answer = current.getValue('state') === 'review_pending';",
});

const workerEndpoint = Acl({
    $id: Now.ID['worker_endpoint'], type: 'rest_endpoint', operation: 'execute', name: 'Engineering Diagnostics Worker',
    roles: [worker], adminOverrides: false,
});

ScriptInclude({
    $id: Now.ID['diagnostics_workflow'], name: 'DiagnosticsWorkflow',
    accessibleFrom: 'package_private', clientCallable: false,
    script: Now.include('../server/diagnostics-workflow.js'),
});

RestApi({
    $id: Now.ID['diagnostics_api'], name: 'Engineering Diagnostics', serviceId: 'engineering_diagnostics',
    consumes: 'application/json', produces: 'application/json', enforceAcl: [workerEndpoint],
    versions: [{ $id: Now.ID['diagnostics_api_v1'], version: 1, isDefault: true }],
    routes: [
        {
            $id: Now.ID['get_diagnostic_request'], name: 'Read queued diagnostic request',
            method: 'GET', path: '/requests/{sys_id}', version: 1,
            authentication: true, authorization: true, enforceAcl: [workerEndpoint],
            script: Now.include('../server/get-request.js'),
        },
        {
            $id: Now.ID['put_diagnostic_analysis'], name: 'Submit a draft analysis',
            method: 'PUT', path: '/requests/{sys_id}/analysis', version: 1,
            authentication: true, authorization: true, enforceAcl: [workerEndpoint],
            script: Now.include('../server/put-analysis.js'),
        },
    ],
});

UiAction({
    $id: Now.ID['queue_diagnostics'], table: requestTable,
    name: 'Request analysis', actionName: 'queue_diagnostics', roles: [analyst], showUpdate: true,
    form: { showButton: true, style: 'primary' },
    condition: "current.getValue('state') === 'draft' && current.getValue('sys_created_by') === gs.getUserName()",
    script: Now.include('../server/queue-action.js'),
});
UiAction({
    $id: Now.ID['approve_diagnostics'], table: requestTable,
    name: 'Approve and post work note', actionName: 'approve_diagnostics', roles: [reviewer], showUpdate: true,
    form: { showButton: true, style: 'primary' },
    condition: "current.getValue('state') === 'review_pending'",
    script: Now.include('../server/approve-action.js'),
});

UiAction({
    $id: Now.ID['reject_diagnostics'], table: requestTable,
    name: 'Reject draft', actionName: 'reject_diagnostics', roles: [reviewer], showUpdate: true,
    form: { showButton: true, style: 'destructive' },
    condition: "current.getValue('state') === 'review_pending'",
    script: Now.include('../server/reject-action.js'),
});

Form({
    table: requestTable, view: default_view,
    sections: [{
        caption: 'Diagnostic request',
        content: [{
            layout: 'one-column', elements: [
                { type: 'table_field', field: 'short_description' },
                { type: 'table_field', field: 'incident' },
                { type: 'table_field', field: 'state' },
                { type: 'table_field', field: 'analysis_id' },
                { type: 'table_field', field: 'mode' },
                { type: 'table_field', field: 'draft_note' },
                { type: 'table_field', field: 'reviewed_by' },
                { type: 'table_field', field: 'posted_at' },
            ],
        }],
    }],
});
