'use strict';

var preferences = require('*/cartridge/config/preferences');
var DEFAULT_MAX_ORDER_QUANTITY = preferences.maxOrderQty || 10;
var BUNDLE_DEFAULT_MAX_ORDER_QUANTITY = 10;

/**
 * get the min and max numbers to display in the quantity drop down.
 * @param {Object} productLineItem - a line item of the basket.
 * @param {number} quantity - number of items for this product
 * @returns {Object} The minOrderQuantity and maxOrderQuantity to display in the quantity drop down.
 */
function getMinMaxQuantityOptions(productLineItem, quantity) {
    var maxOrderQuantity = 'maxOrderQuantity' in productLineItem.product.custom && !empty(productLineItem.product.custom.maxOrderQuantity) ? productLineItem.product.custom.maxOrderQuantity : DEFAULT_MAX_ORDER_QUANTITY;
    var availableToSell = productLineItem.product.availabilityModel
                          && productLineItem.product.availabilityModel.inventoryRecord && productLineItem.product.availabilityModel.inventoryRecord.ATS.value;
    var perpetual = productLineItem.product.availabilityModel
                && productLineItem.product.availabilityModel.inventoryRecord
                && productLineItem.product.availabilityModel.inventoryRecord.perpetual;
    var max;
    if (productLineItem.productInventoryListID) {
        var ProductInventoryMgr = require('dw/catalog/ProductInventoryMgr');
        var inventoryList = ProductInventoryMgr.getInventoryList(productLineItem.productInventoryListID);
        var inventoryRecord = inventoryList.getRecord(productLineItem.product.ID);
        if (inventoryRecord) {
            availableToSell = inventoryRecord.ATS.value;
            perpetual = inventoryRecord.perpetual;
        }
    }

    if (productLineItem.product.bundle === true || productLineItem.product.bundled === true) {
        if (perpetual) {
            max = Math.min(maxOrderQuantity, quantity);
        } else {
            max = Math.min(Math.min(availableToSell, maxOrderQuantity), quantity);
        }
    } else if (productLineItem.product.bundle !== true || productLineItem.product.bundled !== true) {
        if (perpetual) {
            max = Math.max(maxOrderQuantity, quantity);
        } else {
            max = Math.max(Math.min(availableToSell, maxOrderQuantity), quantity);
        }
    }

    return {
        minOrderQuantity: productLineItem.product.minOrderQuantity.value || 1,
        maxOrderQuantity: max
    };
}

module.exports = function (object, productLineItem, quantity) {
    if (productLineItem.product.bundle === true || productLineItem.product.bundled === true) {
        Object.defineProperty(object, 'quantityOptions', {
            enumerable: true,
            value: getMinMaxQuantityOptions(productLineItem, BUNDLE_DEFAULT_MAX_ORDER_QUANTITY)
        });
    } else {
        Object.defineProperty(object, 'quantityOptions', {
            enumerable: true,
            value: getMinMaxQuantityOptions(productLineItem, quantity)
        });
    }
};
