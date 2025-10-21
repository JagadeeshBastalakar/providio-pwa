'use strict';

var base = module.superModule;

//Define scorcher price if available
module.exports = function (object, product, promotions, useSimplePrice, currentOptions) {
    base.call(this, object, product, promotions, useSimplePrice, currentOptions);
    if('scorcherPrice' in product.custom && product.custom.scorcherPrice) {
        Object.defineProperty(object, 'scorcherPrice', {
            enumerable: true,
            value: product.custom.scorcherPrice
        });
    }
};
