'use strict';

var base = module.superModule;

var Site = require('dw/system/Site');
var productLineItemDecorators = require('*/cartridge/models/productLineItem/decorators/index');
var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');

var enableScorchers = corePreferences.getPreference('enableScorchers');
var isPickupInStoreEnabled = Site.getCurrent().getCustomPreferenceValue('enableStorePickUp');
/**
* Decorate product with product line item information
* @param {Object} product - Product Model to be decorated
* @param {dw.catalog.Product} apiProduct - Product information returned by the script API
* @param {Object} options - Options passed in from the factory
* fixPliScorcherPrice() - calling this function in price.js
* @returns {Object} - Decorated product model
*/
module.exports = function productLineItem(product, apiProduct, options) {
    base.call(this, product, apiProduct, options);
    // Scorcher Page changes
    if (enableScorchers) {
        var priceFactory = require('*/cartridge/scripts/factories/price');
        priceFactory.fixPliScorcherPrice(product, options);
    }
    // BOPIS changes
    if (isPickupInStoreEnabled) {
        productLineItemDecorators.inventory(product, apiProduct);
        productLineItemDecorators.storeInventory(product, apiProduct);
    }

    return product;
}
