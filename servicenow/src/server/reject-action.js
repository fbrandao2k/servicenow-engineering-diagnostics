var outcome = new DiagnosticsWorkflow().rejectRequest(current.getUniqueValue());
if (outcome.error) {
    gs.addErrorMessage(outcome.error);
} else {
    gs.addInfoMessage('The diagnostic draft was rejected.');
}
action.setRedirectURL(current);
