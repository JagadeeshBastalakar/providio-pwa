'use strict';

var AbstractProvider = require('./abstractProvider');

var imageProvider = AbstractProvider.extend({
    /**
     * Initialize a ImageProvider instance and adds special ImageProvider properties
     * @constructs ImageProvider
     * @param {Object} options The options object @see abstractProvider.js
     */
    init: function (options) {
        var defaultOptions = {
            provider: 'Default Image Service Provider',
            type: require('*/cartridge/scripts/config/providerTypeConstants').TYPE_IMAGESERVICE
        };

        // eslint-disable-next-line no-underscore-dangle
        this._super(options || defaultOptions);
    },

    /**
     * @param {string} imageObject - Product or ProductVariationAttributeValue (required)
     * @param {Object} viewType - String type of view (resolution) that should be generated (required)
     * @param {string} index - Number position of the image in the list of images for the view type. Defaults to 0 if not provided
     * @return {Object} Product Image Wrapper Object
     */
    getProductImage: function (imageObject, viewType, index) {
        var i = index || 0;
        var image = imageObject.getImage(viewType, i);

        if (image == null) {
            this.providerLogger.warn('Image with index {0} not found for product {1}', i, imageObject.getID());
        }
        
        return image;
    },

    /**
     * @param {string} imageObject - Product or ProductVariationAttributeValue (required)
     * @param {Object} viewType - String type of view (resolution) that should be generated (required)
     * @return {Object} Product Image Wrapper Object
     */
    getProductImages: function (imageObject, viewType) {
        return imageObject.getImages(viewType);
    }
});

module.exports = imageProvider;
