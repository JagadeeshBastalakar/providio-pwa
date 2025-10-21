'use strict';

const LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');

/**
 * Makes service calls to Razorpay.
 * @return {response}
 */
function sendRequest() {
    const service = LocalServiceRegistry.createService('razorpay.service', {
        createRequest: function (service, params) {
            service.setURL(service.getURL() + '/orders');
            service.addHeader('content-type', 'application/json');
            service.setRequestMethod('POST');
            // Service get
            var svcCredential = service.getConfiguration().credential;
            var user = svcCredential.getUser();
            var password = svcCredential.getPassword();
            var token = require('dw/util/StringUtils').encodeBase64((user + ':' + password));
            service.addHeader("Authorization",'Basic '+token);
            return JSON.stringify(params);
        },
        parseResponse: function (service, response) {
            return JSON.parse(response.text);
        },
        getRequestLogMessage: function (request) {
            return request;
        },
        getResponseLogMessage: function (response) {
            return response.text;
        }
    });

    return service;
}

module.exports = {
    sendRequest: sendRequest
};
