'use strict';

var Logger = require('dw/system').Logger;
// var Site = require('dw/system').Site;

var providerConfig = {
    getEnabledProvider: function (event) {
        // example for a event based provider where there is likely a more sophisticated config stored as JSON
        // var emailConfigJSON = Site.getCurrent().getCustomPreferenceValue('provider_email');
        var emailConfigJSON = '{"order_confirmation":"SFMC","password_reset":"SFCC","account_signup":"Adobe"}';
        var emailConfig = {};

        try {
            emailConfig = JSON.parse(emailConfigJSON);
        } catch (e) {
            Logger.error('JSON Parser Error' + e.message);
        }

        return emailConfig[event];
    },
    configType: 'event',
    default: 'emailProvider'
};

module.exports = providerConfig;
