const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const { scope } = require('../now.config.json');

const server = join(__dirname, '../src/server');
const script = readFileSync(join(server, 'diagnostics-workflow.js'), 'utf8');
const id = 'a'.repeat(32);
const incidentId = 'b'.repeat(32);
const fileId = 'c'.repeat(32);
const run = { analysis_id: 'run-42', draft: 'L1 reports a sync timeout.', mode: 'rules' };

function runtime({ role = 'worker', state = 'draft', writable = true, interrupt = false, attachment = {}, race = null } = {}) {
    const request = {
        sys_id: id, sys_mod_count: '0', sys_created_by: 'analyst-a',
        state, incident: incidentId, incident_number: 'INC0001234', attachment_id: fileId,
    };
    const files = [{ sys_id: fileId, file_name: 'diagnostics.txt', size_bytes: '20', content: 'L1 document sync timeout', ...attachment }];
    const workNotes = [];
    const errors = [];
    let guid = 0;

    class GlideRecord {
        values = {};
        criteria = {};
        constructor(table) { assert.equal(table, `${scope}_request`); }
        get(field, requestId) {
            assert.equal(field, 'sys_id');
            this.snapshot = requestId === id ? { ...request } : undefined;
            return Boolean(this.snapshot);
        }
        getValue(key) { return this.snapshot[key] ?? null; }
        getUniqueValue() { return this.snapshot.sys_id; }
        addQuery(key, value) { this.criteria[key] = value; }
        setValue(key, value) { this.values[key] = value; }
        updateMultiple() {
            if (race) {
                const callback = race;
                race = null;
                callback(request);
            }
            if (Object.entries(this.criteria).every(([key, value]) => request[key] === value)) {
                Object.assign(request, this.values, { sys_mod_count: String(Number(request.sys_mod_count) + 1) });
            }
        }
    }

    class GlideRecordSecure {
        constructor(table) { assert.equal(table, 'incident'); }
        get(field, value) { return field === 'sys_id' && value === incidentId; }
        getValue(key) { return key === 'number' ? 'INC0001234' : null; }
        canWrite() { return writable; }
        getElement(key) {
            assert.equal(key, 'work_notes');
            return { canWrite: () => writable };
        }
        update() {
            if (interrupt) return null;
            workNotes.push(this.work_notes);
            return incidentId;
        }
    }

    class GlideSysAttachment {
        getAttachments(table, requestId) {
            assert.equal(table, `${scope}_request`);
            assert.equal(requestId, id);
            let cursor = -1;
            return {
                next() { return ++cursor < files.length; },
                getUniqueValue() { return files[cursor].sys_id; },
                getValue(key) { return files[cursor][key] ?? null; },
            };
        }
        getContent(file) { return file.getValue('content'); }
    }

    const context = {
        Class: { create: () => function () { this.initialize(); } },
        GlideRecord, GlideRecordSecure, GlideSysAttachment,
        GlideDateTime: class { getValue() { return '2026-11-26 00:00:00'; } },
        gs: {
            hasRole: (name) => name === `${scope}.${role}`,
            getUserName: () => role === 'analyst' ? 'analyst-a' : `${role}-a`,
            getUserID: () => 'reviewer-id',
            generateGUID: () => `claim-${++guid}`,
            error: (text) => errors.push(text),
        },
    };
    const workflow = runInNewContext(`${script}\nnew DiagnosticsWorkflow();`, context);
    return { context, workflow, request, files, workNotes, errors };
}

test('only a queued request exposes the frozen text attachment to a worker', () => {
    const { workflow, request } = runtime();
    assert.equal(workflow.getRequest(id).status, 409);
    request.state = 'queued';
    const response = workflow.getRequest(id);
    assert.equal(response.status, 200);
    assert.deepEqual({ ...response.result }, {
        request_id: id, incident_number: 'INC0001234', state: 'queued', log_text: 'L1 document sync timeout',
    });
    request.attachment_id = 'd'.repeat(32);
    assert.equal(workflow.getRequest(id).status, 422);
    for (const state of ['review_pending', 'posted', 'rejected']) {
        request.state = state;
        assert.deepEqual({ ...workflow.getRequest(id).result }, { request_id: id, incident_number: 'INC0001234', state });
    }
    assert.equal(workflow.getRequest('invalid').status, 400);
    assert.equal(workflow.getRequest('e'.repeat(32)).status, 404);
});

test('the requester can queue one owned draft with a bounded .txt attachment', () => {
    const { workflow, request, files } = runtime({ role: 'analyst' });
    request.sys_created_by = 'someone-else';
    assert.equal(workflow.queueRequest(id).status, 404);
    request.sys_created_by = 'analyst-a';
    files.push({ ...files[0], sys_id: 'd'.repeat(32) });
    assert.equal(workflow.queueRequest(id).status, 422);
    files.pop();
    files[0].size_bytes = '24577';
    assert.equal(workflow.queueRequest(id).status, 422);
    files[0].size_bytes = '24576';
    assert.equal(workflow.queueRequest(id).status, 200);
    assert.equal(request.state, 'queued');
    assert.equal(request.attachment_id, fileId);
});

test('a submission is idempotent and preserves reviewer changes on replay', () => {
    const { workflow, request } = runtime({ state: 'queued' });
    assert.equal(workflow.submitAnalysis(id, { ...run, approve: true }).status, 400);
    assert.equal(workflow.submitAnalysis(id, { ...run, draft: 'x'.repeat(3501) }).status, 400);
    assert.equal(workflow.submitAnalysis(id, { ...run, mode: 'raw' }).status, 400);
    assert.equal(workflow.submitAnalysis(id, run).result.state, 'review_pending');
    request.draft_note = 'Edited by reviewer';
    assert.equal(workflow.submitAnalysis(id, { ...run, draft: 'New draft' }).status, 200);
    assert.equal(request.draft_note, 'Edited by reviewer');
    assert.equal(workflow.submitAnalysis(id, { ...run, analysis_id: 'different' }).status, 409);
    assert.equal(workflow.approveRequest(id).status, 403);
    assert.equal(workflow.rejectRequest(id).status, 403);
});

test('only a reviewer who can write work notes publishes one approved draft', () => {
    const denied = runtime({ role: 'reviewer', state: 'review_pending', writable: false });
    denied.request.draft_note = run.draft;
    assert.equal(denied.workflow.submitAnalysis(id, run).status, 403);
    assert.equal(denied.workflow.approveRequest(id).status, 403);
    assert.deepEqual(denied.workNotes, []);

    const { workflow, request, workNotes } = runtime({ role: 'reviewer', state: 'review_pending' });
    request.draft_note = 'Saved human revision';
    assert.equal(workflow.approveRequest(id).status, 200);
    assert.equal(workflow.approveRequest(id).status, 409);
    assert.equal(request.state, 'posted');
    assert.equal(request.reviewed_by, 'reviewer-id');
    assert.deepEqual(workNotes, [`[Engineering Diagnostics ${id}]\nSaved human revision`]);
});

test('rejection records the reviewer and closes the request without an incident write', () => {
    const { workflow, request, workNotes } = runtime({ role: 'reviewer', state: 'review_pending' });
    request.draft_note = 'Rejected draft';
    assert.equal(workflow.rejectRequest(id).status, 200);
    assert.equal(request.state, 'rejected');
    assert.equal(request.reviewed_by, 'reviewer-id');
    assert.equal(workflow.approveRequest(id).status, 409);
    assert.deepEqual(workNotes, []);
});

test('a competing state transition cannot acquire a second posting claim', () => {
    const simulatedRace = (request) => {
        request.state = 'posting';
        request.claim_id = 'someone-else';
        request.sys_mod_count = '1';
    };
    const { workflow, request, workNotes } = runtime({ role: 'reviewer', state: 'review_pending', race: simulatedRace });
    request.draft_note = run.draft;
    assert.equal(workflow.approveRequest(id).status, 409);
    assert.deepEqual(workNotes, []);
});

test('an interrupted incident update leaves a visible claim and blocks blind retries', () => {
    const { workflow, request, workNotes, errors } = runtime({ role: 'reviewer', state: 'review_pending', interrupt: true });
    request.draft_note = run.draft;
    assert.equal(workflow.approveRequest(id).status, 500);
    assert.equal(request.state, 'posting');
    assert.equal(workflow.approveRequest(id).status, 409);
    assert.deepEqual(workNotes, []);
    assert.equal(errors.length, 1);
});

test('REST resource scripts send the payload once and use the native result envelope', () => {
    const { context } = runtime({ state: 'queued' });
    const request = { pathParams: { sys_id: id }, body: { data: run } };
    const response = {
        setHeader() {},
        setStatus(status) { this.status = status; },
        setBody(payload) { this.body = { result: payload }; },
    };
    const execute = (name) => runInNewContext(readFileSync(join(server, name), 'utf8'), { ...context, request, response });
    runInNewContext(script, context);
    execute('get-request.js');
    assert.equal(response.status, 200);
    assert.equal(response.body.result.state, 'queued');
    execute('put-analysis.js');
    assert.equal(response.status, 200);
    assert.equal(response.body.result.analysis_id, run.analysis_id);
});
