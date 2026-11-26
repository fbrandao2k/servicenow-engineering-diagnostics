var outcome = new DiagnosticsWorkflow().approveRequest(current.getUniqueValue());
if (outcome.error) {
    gs.addErrorMessage(outcome.error);
} else {
    gs.addInfoMessage('The reviewed work note was posted to the linked incident.');
}
action.setRedirectURL(current);
