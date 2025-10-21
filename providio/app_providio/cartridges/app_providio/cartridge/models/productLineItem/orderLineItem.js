'use strict';

var base = module.superModule;

var productDecorators = require('*/cartridge/models/product/decorators/index');
var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
var enableScorchers = corePreferences.getPreference('enableScorchers');

/**
 * Decorate product with product line item information from within an order
 * @param {Object} product - Product Model to be decorated
 * @param {dw.catalog.Product} apiProduct - Product information returned by the script API
 * @param {Object} options - Options passed in from the factory
 * @property {dw.catalog.ProductVarationModel} options.variationModel - Variation model returned by the API
 * @property {Object} options.lineItemOptions - Options provided on the query string
 * @property {dw.catalog.ProductOptionModel} options.currentOptionModel - Options model returned by the API
 * @property {dw.util.Collection} options.promotions - Active promotions for a given product
 * @property {number} options.quantity - Current selected quantity
 * @property {Object} options.variables - Variables passed in on the query string
 *
 * @returns {Object} - Decorated product model
 */
module.exports = function orderLineItem(product, apiProduct, options) {
    base.call(this, product, apiProduct, options);
    productDecorators.price(product, apiProduct, options.promotions, false, options.currentOptionModel);
    // scorcher page changes
    if (enableScorchers) {
        var priceFactory = require('*/cartridge/scripts/factories/price');
        priceFactory.fixPliScorcherPrice(product, options);
    }
    return product;
}
