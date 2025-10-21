'use strict';

function getStoreInventory (product) {
    var StoreMgr = require('dw/catalog/StoreMgr');
    var ProductInventoryMgr = require('dw/catalog/ProductInventoryMgr');
    var productId = product.ID;
    var productStoreInventory = null;
    if (session.custom.storeId) {
        var store = StoreMgr.getStore(session.custom.storeId);
        var mInventoryList = (store && store.custom.inventoryListId) ? ProductInventoryMgr.getInventoryList(store.custom.inventoryListId) : null;
        productStoreInventory = (mInventoryList && mInventoryList.getRecord(productId)) ? mInventoryList.getRecord(productId).stockLevel.value : null;
    }
    return productStoreInventory;
}

module.exports = function (object, product) {
    Object.defineProperty(object, 'storeInventory', {
        enumerable: true,
        value: getStoreInventory(product)
    });
};
