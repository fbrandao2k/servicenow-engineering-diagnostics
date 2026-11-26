(function process(request, response) {
    var workflow = new DiagnosticsWorkflow();
    var body;
    try {
        body = request.body.data;
    } catch (error) {
        workflow.sendResponse(response, { status: 400, error: 'Provide a valid JSON request body.' });
        return;
    }
    workflow.sendResponse(response, workflow.submitAnalysis(String(request.pathParams.sys_id || ''), body));
})(request, response);
