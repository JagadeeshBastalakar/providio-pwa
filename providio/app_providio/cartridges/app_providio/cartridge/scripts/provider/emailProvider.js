'use strict';

var AbstractProvider = require('./abstractProvider');

var emailProvider = AbstractProvider.extend({
    /**
     * Initialize a Email Provider instance and adds special Email Provider properties
     *
     * @constructs EmailProvider
     *
     * @param {Object} options The options object @see abstractProvider.js
     *
     */
    init: function (options) {
        var defaultOptions = {
            provider: 'Default Email Provider',
            type: require('*/cartridge/scripts/config/providerTypeConstants').TYPE_EMAIL
        };
        var initOptions = !empty(options) ? options : defaultOptions;

        // eslint-disable-next-line no-underscore-dangle
        this._super(initOptions);
    },

    sendPasswordResetEmail: function () { return true; },
    sendorderConfirmationEmail: function () { return true; },
    sendAccountSignupEmail: function () { return true; }
});

module.exports = emailProvider;
