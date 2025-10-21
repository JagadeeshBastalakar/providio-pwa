'use strict';

/**
 * int_reCaptchaTokenVerification service
 * @param {string} serviceName - the name of the service
 * @returns {dw.svc.LocalServiceRegistry} - the service instance
 */
module.exports = function (serviceName) {
    var LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
    return LocalServiceRegistry.createService(serviceName, {
        /**
         * Creates a request object to be used when calling the service.
         * @param {HTTPService} service - the Google.Captcha Service service instance
         * @param {string} token - the reCaptcha token (from the client-side initialization call)
         * @param {string} remoteip - the user's remoteip
         */
        createRequest: function (service, token, remoteip) {
            var Site = require('dw/system/Site');
            var secret = Site.getCurrent().getCustomPreferenceValue('reCaptchaSecretKey');

            service.addParam('secret', encodeURIComponent(secret));
            service.addParam('response', encodeURIComponent(token));
            service.addParam('remoteip', encodeURIComponent(remoteip));

            service.setRequestMethod('POST');
            service.addHeader('Content-Type', 'application/x-www-form-urlencoded; charset=UTF-8');
        },

        /**
         * Creates a response object from a successful service call.
         * @param {HTTPService} service - the Google.Captcha Service service instance
         * @param {Result} response - Represents the result of a service call.
         * @returns {Result} - Represents the result of a service call.
         */
        parseResponse: function (service, response) {
            if (response.statusCode === 200 || response.statusCode === 201) {
                return JSON.parse(response.text);
            }

            throw new Error(serviceName + ' service failed with status code: ' + service.statusCode);
        },

        /**
        * Method to get Request log messages
        * @param {Object} request The request Object
        * @returns {Object} The request logs
        */
        getRequestLogMessage: function (request) {
            return request;
        },

        /**
        * Method to show Response log messages
        * @param {Object} response The request Object
        * @returns {Object} The response logs
        */
        getResponseLogMessage: function (response) {
            return response.text;
        }
    });
};
