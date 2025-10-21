'use strict';

var AbstractProvider = require('./abstractProvider');

var trackingProvider = AbstractProvider.extend({
    /**
     * Initialize a TrackingProvider instance and adds special TrackingProvider properties
     *
     * @constructs TrackingProvider
     *
     * @param {Object} options The options object @see abstractProvider.js
     *
     */
    init: function (options) {
        var defaultOptions = {
            provider: 'Default Tracking Provider',
            type: require('*/cartridge/scripts/config/providerTypeConstants').TYPE_TRACKING
        };
        var initOptions = !empty(options) ? options : defaultOptions;

        // eslint-disable-next-line no-underscore-dangle
        this._super(initOptions);
    }
});

module.exports = trackingProvider;
