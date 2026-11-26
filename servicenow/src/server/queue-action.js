var outcome = new DiagnosticsWorkflow().queueRequest(current.getUniqueValue());
if (outcome.error) {
    gs.addErrorMessage(outcome.error);
} else {
    gs.addInfoMessage('Diagnostic request queued.');
}
action.setRedirectURL(current);
