'use strict';

var LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');

/**
 * Send viewProduct service - get UUID and Request ID
 * @returns {object} - the service result
 */
function sendViewProduct() {
    var sendViewProduct = LocalServiceRegistry.createService("einstein.send.viewProduct", {
        createRequest: function (service, einsteinSendViewProduct) {
            var clientId = service.getConfiguration().credential.password;
            service.addHeader('Content-Type', 'application/json');
            service.addHeader('x-cq-client-id', clientId);
            return JSON.stringify(einsteinSendViewProduct);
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

    return sendViewProduct;
}

/**
 * Send viewReco service - get UUID and Request ID
 * @returns {object} - the service result
 */
function sendViewReco() {
    var sendViewProduct = LocalServiceRegistry.createService("einstein.send.viewreco", {
        createRequest: function (service, einsteinSendViewReco) {
            var clientId = service.getConfiguration().credential.password;
            service.addHeader('Content-Type', 'application/json');
            service.addHeader('x-cq-client-id', clientId);
            return JSON.stringify(einsteinSendViewReco);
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

    return sendViewProduct;
}

module.exports = {
    sendViewProduct: sendViewProduct,
    sendViewReco : sendViewReco
};
