'use strict';

/**
 * Creates an array of custom box product line items
 * @param {Object} customBoxItems - product line items of the basket
 * @returns {Array} an array of custom box line items.
 */
function createCustomBoxProductLineItemArray(customBoxItems) {
    var allСustomBoxItems = [];
    var customBoxItems = JSON.parse(customBoxItems);

    // Populate custom box array
    for (var key in customBoxItems) {
        allСustomBoxItems.push(customBoxItems[key]);
    }

    return allСustomBoxItems;
}
/**
 *
 * @param {string} SKU - the product SKU
 * @returns {string} the product name
 */
function returnLogoName(SKU) {
    var ProductMgr = require('dw/catalog/ProductMgr');
    var product = ProductMgr.getProduct(SKU);
    if (product) {
        return product.name;
    }
}

module.exports = {
    createCustomBoxProductLineItemArray: createCustomBoxProductLineItemArray,
    ReturnLogoName: returnLogoName
};
