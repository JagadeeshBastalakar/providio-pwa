'use strict';

var Site = require('dw/system/Site');

module.exports = {
    SERVICES: {
        VERIFY_RECAPTCHA: 'int_reCaptchaTokenVerification'
    },

    URLS: {
        BASE: 'https://www.google.com/recaptcha/api.js?render='
    },

    LOGGER: {
        METHODS: {
            VERIFY_RECAPTCHA: 'VerifyRecaptcha'
        },
        FILENAME: Site.getCurrent().getName().toUpperCase()
    },

    isEnabled: function () {
        return Site.getCurrent().getCustomPreferenceValue('reCaptchaEnabled');
    },

    getBotScoreThreshold: function () {
        return Site.getCurrent().getCustomPreferenceValue('reCaptchaBotScoreThreshold');
    },

    getSiteKey: function () {
        return Site.getCurrent().getCustomPreferenceValue('reCaptchaSiteKey');
    },

    getClientUrl: function () {
        return this.URLS.BASE + this.getSiteKey();
    },

    getHtml: function (action) {
        var srcUrl = this.getClientUrl();
        var siteKey = this.getSiteKey();

        return '<script src=' + srcUrl + '></script> ' +
               '<input type="hidden" name="g-recaptcha-response" data-sitekey=' + siteKey + ' /> ' +
               '<input type="hidden" name="g-recaptcha-action" value=' + action + ' />';
    },

    validate: function (token, remoteip) {
        var recaptchaService = require('*/cartridge/scripts/recaptcha/services/recaptcha');
        return recaptchaService(this.SERVICES.VERIFY_RECAPTCHA).call(token, remoteip);
    },

    getLogger: function () {
        var Logger = require('dw/system/Logger');
        return Logger.getLogger(this.FILENAME, this.LOGGER.METHODS.VERIFY_RECAPTCHA);
    }
};
