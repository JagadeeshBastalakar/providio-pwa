'use strict';
 
var decorators = require('*/cartridge/models/product/decorators/index');
 
var base = module.superModule;
 
module.exports = function bundleProduct(product, apiProduct, options, factory) {
    Object.defineProperty(product, 'images', { configurable: true });
    base.call(this, product, apiProduct, options, factory);
    decorators.images(product, apiProduct, { types: ['large', 'small', 'pdp', 'hi-res'], quantity: 'all' });
    return product;
};