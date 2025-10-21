'use strict';

var AbstractProvider = require('./abstractProvider');

var reviewProvider = AbstractProvider.extend({
	/**
     * Initialize a ReviewProvider instance and adds special ReviewProvider properties
     * @constructs ReviewProvider
     * @param {Object} options The options object @see abstractProvider.js
     */
    init: function (options) {
        var defaultOptions = {
            provider: 'Default Review Provider',
            type: require('*/cartridge/scripts/config/providerTypeConstants').TYPE_REVIEWSERVICE
        };

        var initOptions = !empty(options) ? options : defaultOptions;

        // eslint-disable-next-line no-underscore-dangle
        this._super(initOptions);
    },

});

module.exports = reviewProvider;