'use strict';

var reviewProvider = require('~/cartridge/scripts/provider/reviewServiceProvider');

var reviewProviders = reviewProvider.extend({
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

    appendData: function (viewData) {
        viewData.schemaData = viewData.schemaData || {};
        viewData.schemaData['@id'] = viewData.product.id;

        return viewData;
    }

});

module.exports = reviewProviders;
