var DiagnosticsWorkflow = Class.create();
DiagnosticsWorkflow.prototype = {
    initialize: function () {
        this.table = 'x_sned_diagnostics_request';
        this.roles = {
            analyst: 'x_sned_diagnostics.analyst',
            reviewer: 'x_sned_diagnostics.reviewer',
            worker: 'x_sned_diagnostics.worker'
        };
        this.maxLogBytes = 24 * 1024;
        this.maxDraftLength = 3500;
    },

    getRequest: function (id) {
        if (!gs.hasRole(this.roles.worker)) {
            return this._failure(403, 'A diagnostic worker role is required.');
        }
        if (!this._validSysId(id)) {
            return this._failure(400, 'A valid diagnostic request sys_id is required.');
        }
        var record = this._record(id);
        if (!record) {
            return this._failure(404, 'Diagnostic request not found.');
        }
        var state = record.getValue('state');
        var result = { request_id: id, incident_number: record.getValue('incident_number'), state: state };
        if (state === 'review_pending' || state === 'posted' || state === 'rejected') {
            return { status: 200, result: result };
        }
        if (state !== 'queued') {
            return this._failure(409, 'Only a queued request supplies a log for analysis.');
        }
        var log = this._readLog(id, record.getValue('attachment_id'));
        if (log.error) {
            return log;
        }
        result.log_text = log.text;
        return { status: 200, result: result };
    },

    submitAnalysis: function (id, body) {
        if (!gs.hasRole(this.roles.worker)) {
            return this._failure(403, 'A diagnostic worker role is required.');
        }
        if (!this._validSysId(id)) {
            return this._failure(400, 'A valid diagnostic request sys_id is required.');
        }
        if (!this._validAnalysis(body)) {
            return this._failure(400, 'Provide only analysis_id, draft, and mode (rules or crew), within the documented limits.');
        }
        var record = this._record(id);
        if (!record) {
            return this._failure(404, 'Diagnostic request not found.');
        }
        if (record.getValue('state') === 'queued') {
            record = this._transition(record, {
                state: 'review_pending',
                analysis_id: body.analysis_id,
                draft_note: body.draft.trim(),
                mode: body.mode
            });
        }
        if (!record || record.getValue('analysis_id') !== body.analysis_id) {
            return this._failure(409, 'The request is not queued or has a different submitted analysis ID.');
        }
        // An idempotent retry never overwrites evidence or a reviewer edit.
        return { status: 200, result: {
            request_id: id,
            state: record.getValue('state'),
            analysis_id: record.getValue('analysis_id')
        } };
    },

    queueRequest: function (id) {
        if (!gs.hasRole(this.roles.analyst)) {
            return this._failure(403, 'A diagnostic analyst role is required.');
        }
        var record = this._record(id);
        if (!record || record.getValue('sys_created_by') !== gs.getUserName()) {
            return this._failure(404, 'Your diagnostic request could not be found.');
        }
        if (record.getValue('state') !== 'draft') {
            return this._failure(409, 'Only a saved draft request can be queued.');
        }
        var incident = new GlideRecordSecure('incident');
        if (!incident.get('sys_id', record.getValue('incident')) || !incident.getValue('number')) {
            return this._failure(400, 'Select a saved incident you can read.');
        }
        var log = this._readLog(id);
        if (log.error) {
            return log;
        }
        var queued = this._transition(record, {
            state: 'queued',
            attachment_id: log.id,
            incident_number: incident.getValue('number')
        });
        if (!queued || queued.getValue('state') !== 'queued') {
            return this._failure(409, 'The request changed. Reload it before you queue it again.');
        }
        return { status: 200 };
    },

    approveRequest: function (id) {
        if (!gs.hasRole(this.roles.reviewer)) {
            return this._failure(403, 'A diagnostic reviewer role is required.');
        }
        var record = this._record(id);
        if (!record || record.getValue('state') !== 'review_pending') {
            return this._failure(409, 'This request is no longer awaiting review.');
        }
        var note = record.getValue('draft_note');
        if (!this._validDraft(note)) {
            return this._failure(400, 'Save a nonempty draft before you approve it.');
        }
        var incident = new GlideRecordSecure('incident');
        if (!incident.get('sys_id', record.getValue('incident')) || !incident.canWrite() || !incident.getElement('work_notes').canWrite()) {
            return this._failure(403, 'You need permission to write work notes on the linked incident.');
        }

        // Only the transaction holding this claim may append the journal entry.
        var claim = gs.generateGUID();
        var posting = this._transition(record, { state: 'posting', claim_id: claim, reviewed_by: gs.getUserID() });
        if (!posting || posting.getValue('state') !== 'posting' || posting.getValue('claim_id') !== claim) {
            return this._failure(409, 'The request changed during approval. Reload before taking further action.');
        }
        var marker = '[Engineering Diagnostics ' + id + ']';
        try {
            incident.work_notes = marker + '\n' + note.trim();
            if (!incident.update()) {
                return this._interruptedPublication(id);
            }
            var posted = this._transition(posting, { state: 'posted', posted_at: new GlideDateTime().getValue() });
            if (!posted || posted.getValue('state') !== 'posted') {
                return this._interruptedPublication(id);
            }
        } catch (error) {
            return this._interruptedPublication(id);
        }
        return { status: 200 };
    },

    rejectRequest: function (id) {
        if (!gs.hasRole(this.roles.reviewer)) {
            return this._failure(403, 'A diagnostic reviewer role is required.');
        }
        var record = this._record(id);
        if (!record || record.getValue('state') !== 'review_pending') {
            return this._failure(409, 'This request is no longer awaiting review.');
        }
        var claim = gs.generateGUID();
        var rejected = this._transition(record, { state: 'rejected', claim_id: claim, reviewed_by: gs.getUserID() });
        if (!rejected || rejected.getValue('claim_id') !== claim) {
            return this._failure(409, 'The request changed during review. Reload it to see the current outcome.');
        }
        return { status: 200 };
    },

    sendResponse: function (response, outcome) {
        response.setHeader('Cache-Control', 'no-store');
        if (outcome.error) {
            var serviceError = new sn_ws_err.ServiceError();
            serviceError.setStatus(outcome.status);
            serviceError.setMessage(outcome.error);
            response.setError(serviceError);
            return;
        }
        response.setStatus(outcome.status);
        // ServiceNow serializes setBody() inside the standard result envelope.
        response.setBody(outcome.result);
    },

    _readLog: function (id, attachmentId) {
        var attachments = new GlideSysAttachment();
        var files = attachments.getAttachments(this.table, id);
        var selectedId;
        var text;
        while (files.next()) {
            var fileId = files.getUniqueValue();
            var fileName = files.getValue('file_name') || '';
            if ((attachmentId && fileId !== attachmentId) || !/\.txt$/i.test(fileName)) {
                continue;
            }
            if (selectedId) {
                return this._failure(422, 'Attach exactly one UTF-8 .txt log to the request.');
            }
            var size = Number(files.getValue('size_bytes'));
            if (!size || size > this.maxLogBytes) {
                return this._failure(422, 'The .txt attachment must be nonempty and at most 24 KiB.');
            }
            selectedId = fileId;
            var content = attachments.getContent(files);
            text = content == null ? '' : String(content);
        }
        if (!selectedId || !text || !text.trim() || text.indexOf('\u0000') !== -1 || text.indexOf('\uFFFD') !== -1) {
            return this._failure(422, 'A readable, nonempty UTF-8 .txt log is required.');
        }
        return { id: selectedId, text: text };
    },

    _transition: function (snapshot, values) {
        var id = snapshot.getUniqueValue();
        var update = new GlideRecord(this.table);
        update.addQuery('sys_id', id);
        update.addQuery('state', snapshot.getValue('state'));
        update.addQuery('sys_mod_count', snapshot.getValue('sys_mod_count'));
        for (var field in values) {
            if (Object.prototype.hasOwnProperty.call(values, field)) {
                update.setValue(field, values[field]);
            }
        }
        // Apply the state and revision predicates in the update, not just a preceding read.
        update.updateMultiple();
        return this._record(id);
    },

    _record: function (id) {
        if (!this._validSysId(id)) {
            return null;
        }
        var record = new GlideRecord(this.table);
        return record.get('sys_id', id) ? record : null;
    },

    _validSysId: function (id) {
        return typeof id === 'string' && /^[a-f0-9]{32}$/.test(id);
    },

    _validAnalysis: function (body) {
        return body && typeof body === 'object' && Object.keys(body).length === 3 &&
            typeof body.analysis_id === 'string' && /^[A-Za-z0-9._:-]{1,128}$/.test(body.analysis_id) &&
            this._validDraft(body.draft) && (body.mode === 'rules' || body.mode === 'crew');
    },

    _validDraft: function (draft) {
        return typeof draft === 'string' && draft.length <= this.maxDraftLength && Boolean(draft.trim()) &&
            draft.indexOf('\u0000') === -1;
    },

    _failure: function (status, message) {
        return { status: status, error: message };
    },

    _interruptedPublication: function (id) {
        gs.error('Engineering Diagnostics publication needs reconciliation for request ' + id);
        return this._failure(500, 'Publication was interrupted. Verify the linked incident work notes before retrying.');
    },

    type: 'DiagnosticsWorkflow'
};
