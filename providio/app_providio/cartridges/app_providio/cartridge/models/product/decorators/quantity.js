'use strict';

var _super = module.superModule;

var preferences = require('*/cartridge/config/preferences');
var DEFAULT_MAX_ORDER_QUANTITY = preferences.maxOrderQty || 10;
var BUNDLE_DEFAULT_MAX_ORDER_QUANTITY = 10;

/**
 * Set the available quantity as maximum Order Quantity
 *
 * @param {dw.catalog.Product} product - Product
 * @return {number} - maximum order quantity
 */
function getcustomMaxOrderQuantity(product) {
    var customMaxOrderQuantity = DEFAULT_MAX_ORDER_QUANTITY;
    var availableToSell = product.availabilityModel && product.availabilityModel.inventoryRecord && product.availabilityModel.inventoryRecord.ATS.value || 0;
    if (availableToSell && customMaxOrderQuantity > availableToSell) {
        customMaxOrderQuantity = availableToSell;
    }
    return customMaxOrderQuantity;
}

module.exports = function (object, product, quantity) {
    _super.call(this, object, product, quantity);

    if (dw.system.Site.getCurrent().getCustomPreferenceValue('enableCustomQuantitySelector')) {
        Object.defineProperty(object, 'customMaxOrderQuantity', {
            enumerable: true,
            value: getcustomMaxOrderQuantity(product)
        });
    } else if (!dw.system.Site.getCurrent().getCustomPreferenceValue('enableCustomQuantitySelector')) {
        if (object.productType === 'bundle' || object.productType === 'optionProduct') {
            Object.defineProperty(object, 'customMaxOrderQuantity', {
                enumerable: true,
                value: BUNDLE_DEFAULT_MAX_ORDER_QUANTITY
            });
        }
    }
};
