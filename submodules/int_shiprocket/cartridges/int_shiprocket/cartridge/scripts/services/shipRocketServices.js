'use strict';

var LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');

/**
 * Makes service calls to shipRocket to get the inventory details.
 * @return {response}
 */
function getInventoryDetails() {
    return LocalServiceRegistry.createService('shiprocket.http.getinventory', {
        createRequest: function (svc) {
            return null; // No body for GET request
        },
        parseResponse: function (svc, response) {
            return JSON.parse(response.text);
        }
    });
}

/**
 * Makes service calls to shipRocket to update the inventory status.
 * @return {response}
 */
function updateInventoryStatus() {
    return LocalServiceRegistry.createService('shiprocket.http.updateinventory', {
        createRequest: function (svc,params) {
            return JSON.stringify({
                quantity: params.quantity,
                action : 'remove'
            });
        },
        parseResponse: function (svc, response) {
            return JSON.parse(response.text);
        }
    });
}

/**
 * Makes service calls to shipRocket to send the order details.
 * @return {response}
 */
function sendOrderDetails() {
    return LocalServiceRegistry.createService('shiprocket.http.order', {
        createRequest: function (svc,request) {
            return request; // No body for GET request
        },
        parseResponse: function (svc, response) {
            return JSON.parse(response.text);
        }
    });
}

/**
 * Makes service calls to shipRocket to get the auth token.
 * @return {response}
 */
function getAuthToken() {
    return LocalServiceRegistry.createService('shiprocket.http.auth', {
        createRequest: function(service, params) {
            service.addHeader('Content-Type', 'application/json');
            service.setRequestMethod('POST');
            return JSON.stringify({
                email: params.email,
                password: params.password
            });
        },
        parseResponse: function(service, response) {
            return JSON.parse(response.text);
        }
    });
}

/**
 * Makes service calls to shipRocket to get the courier services.
 * @return {response}
 */
function getCourierServices() {
    return LocalServiceRegistry.createService('shiprocket.http.shipping', {
        createRequest: function (svc) {
            return null; // No body for GET request
        },
        parseResponse: function (svc, response) {
            return JSON.parse(response.text);
        }
    });
}

module.exports = {
    getCourierServices: getCourierServices,
    getAuthToken: getAuthToken,
    sendOrderDetails: sendOrderDetails,
    updateInventoryStatus: updateInventoryStatus,
    getInventoryDetails: getInventoryDetails
};
