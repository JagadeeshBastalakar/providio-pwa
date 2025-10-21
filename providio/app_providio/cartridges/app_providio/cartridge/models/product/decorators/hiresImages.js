'use strict';

var BaseImageModel = require('app_storefront_base/cartridge/models/product/productImages');

module.exports = function (object, product, config) {
    Object.defineProperty(object, 'hiresImages', {
        enumerable: true,
        value: new BaseImageModel(product, config)
    });
};
