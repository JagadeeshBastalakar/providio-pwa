'use strict';

var AbstractProvider = require('./abstractProvider');

var taxProvider = AbstractProvider.extend({
	/**
     * Initialize a TaxProvider instance and adds special TaxProvider properties
     * @constructs TaxProvider
     * @param {Object} options The options object @see abstractProvider.js
     */
    init: function (options) {
        var defaultOptions = {
            provider: 'Default Tax Provider',
            type: require('*/cartridge/scripts/config/providerTypeConstants').TYPE_TAXSERVICE
        };

        var initOptions = !empty(options) ? options : defaultOptions;

        // eslint-disable-next-line no-underscore-dangle
        this._super(initOptions);
    },

});

module.exports = taxProvider;