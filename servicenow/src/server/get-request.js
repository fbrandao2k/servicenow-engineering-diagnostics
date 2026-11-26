(function process(request, response) {
    var workflow = new DiagnosticsWorkflow();
    workflow.sendResponse(response, workflow.getRequest(String(request.pathParams.sys_id || '')));
})(request, response);
