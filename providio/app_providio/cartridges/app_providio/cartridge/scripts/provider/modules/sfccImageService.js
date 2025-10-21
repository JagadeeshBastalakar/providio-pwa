'use strict';

var imageServiceProvider = require('~/cartridge/scripts/provider/imageServiceProvider');

var sfccImageServiceProvider = imageServiceProvider.extend({
    /**
	 * Initialize a ImageProvider instance and adds special ImageProvider properties
	 * @constructs ImageProvider
	 */
    init: function () {
        var options = {
            provider: 'SFCC Imaging Service Provider',
            type: require('*/cartridge/scripts/config/providerTypeConstants').TYPE_IMAGESERVICE
        };
        this._super(options);
    },

    getProductImage: function (imageObject, viewType, index) {
        var ProductImageDIS = require('*/cartridge/scripts/helpers/ProductImageDIS');
        return ProductImageDIS.getImage(imageObject, viewType, index);
    },

    getProductImages: function (imageObject, viewType) {
        var ProductImageDIS = require('*/cartridge/scripts/helpers/ProductImageDIS');
        return ProductImageDIS.getImages(imageObject, viewType);
    }

});

module.exports = sfccImageServiceProvider;
