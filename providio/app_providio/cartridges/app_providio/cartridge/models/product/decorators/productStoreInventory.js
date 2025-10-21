'use strict';

function getProductStoreInventory(apiProduct) {
    var productStoreInventory = null;
    try {
        var Site = require('dw/system/Site');
        var isPickupInStoreEnabled = Site.getCurrent().getCustomPreferenceValue('enableStorePickUp');
        if (isPickupInStoreEnabled && session.custom.storeId) {
            var StoreMgr = require('dw/catalog/StoreMgr');
            var ProductInventoryMgr = require('dw/catalog/ProductInventoryMgr');
            var store = StoreMgr.getStore(session.custom.storeId);
            var inventoryList = store && store.custom.inventoryListId ? ProductInventoryMgr.getInventoryList(store.custom.inventoryListId) : null;
            var inventoryRecord = inventoryList && inventoryList.getRecord(apiProduct.ID) || null;
            productStoreInventory =   inventoryRecord ? inventoryRecord.stockLevel.value : null;
        }
    } catch (error) {
        var Logger = require('dw/system/Logger');
        Logger.error("productStoreInventory.js. Error- {0}. Stack-{1}", error.message, error.stack);
    }
    return productStoreInventory;
}

module.exports = function (object, apiProduct) {
    Object.defineProperty(object,'productStoreInventory', {
        enumerable: true,
        value: getProductStoreInventory(apiProduct)
    });
}
