'use strict';

var base = module.superModule;

/**
 * Restrict the qty select drop down on wish list product card page to a minimum of total instock qty or default value
 * returns max orderable qty for item on a wish list
 * @param {dw.customer.ProductListItem} productListItemObject - Item in a product list
 * @returns {number} quantity - Number of max orderable items for this product- Default value is 10
 */
function getMaxOrderQty(productListItemObject) {
    var preferences = require('*/cartridge/config/preferences');
    var DEFAULT_MAX_ORDER_QUANTITY = preferences.maxOrderQty || 10;
    var availableToSell;
    if (productListItemObject.product.availabilityModel.inventoryRecord) {
        availableToSell = productListItemObject.product.availabilityModel.inventoryRecord.ATS.value;
    }

    // Updating the bundleproduct's max qunatity in wishlist.
    if (productListItemObject.product.bundle) {
        DEFAULT_MAX_ORDER_QUANTITY = 10;
    }

    return Math.min(availableToSell, DEFAULT_MAX_ORDER_QUANTITY);
}
/**
 * Address class that represents an productListItem
 * @param {dw.customer.ProductListItem} productListItemObject - Item in a product list
 * @constructor
 */
function productListItem(productListItemObject) {
    base.call(this, productListItemObject);
    this.productListItem.maxOrderQuantity = getMaxOrderQty(productListItemObject);
}

module.exports = productListItem;
