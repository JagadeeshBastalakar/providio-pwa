'use strict';

var base = module.superModule;

/**
 * Searches for stores and creates a plain object of the stores returned by the search
 * @param {string} radius - selected radius
 * @param {string} postalCode - postal code for search
 * @param {string} lat - latitude for search by latitude
 * @param {string} long - longitude for search by longitude
 * @param {Object} geolocation - geloaction object with latitude and longitude
 * @param {boolean} showMap - boolean to show map
 * @param {dw.web.URL} url - a relative url
 * @returns {Object} a plain object containing the results of the search
 */
function getStores(radius, postalCode, city, lat, long, geolocation, showMap, url) {
    var StoresModel = require('*/cartridge/models/stores');
    var storeDetailHelper = require('*/cartridge/scripts/helpers/storeDetailHelper');
    var StoreMgr = require('dw/catalog/StoreMgr');
    var Site = require('dw/system/Site');
    var URLUtils = require('dw/web/URLUtils');
    var countryCode = geolocation.countryCode;
    var distanceUnit = countryCode === 'US' ? 'mi' : 'km';
    var resolvedRadius = radius ? parseInt(radius, 10) : 15;
    var storeMgrResult = null;
    var searchKey = {};
    var location = {};
    var storePostalCode = storeDetailHelper.getDefaultStorePostalCode();

    if (postalCode && postalCode !== '') {
        if (postalCode == 'showAll') {
            // find all stores by coordinates (detect location)
            location.lat = lat && long ? parseFloat(lat) : geolocation.latitude;
            location.long = long && lat ? parseFloat(long) : geolocation.longitude;
            resolvedRadius = 15000;

            storeMgrResult = StoreMgr.searchStoresByCoordinates(location.lat, location.long, distanceUnit, resolvedRadius);
            searchKey = { lat: location.lat, long: location.long };
        } else {
            // find by postal code
            storeMgrResult = StoreMgr.searchStoresByPostalCode(
                countryCode,
                postalCode,
                distanceUnit,
                null,
                'countryCode = {0}',
                countryCode
            );
            searchKey = {
                postalCode: searchKey
            };
        }
    } else if (city && city != '') {
        storeMgrResult = StoreMgr.searchStoresByPostalCode(
            countryCode,
            storePostalCode,
            distanceUnit,
            null,
            'countryCode = {0} AND city ILIKE {1}',
            countryCode,
            city
        );
    } else {
        // find by coordinates (detect location)
        location.lat = lat && long ? parseFloat(lat) : geolocation.latitude;
        location.long = long && lat ? parseFloat(long) : geolocation.longitude;
        storeMgrResult = StoreMgr.searchStoresByCoordinates(location.lat, location.long, distanceUnit, resolvedRadius);
        searchKey = { lat: location.lat, long: location.long };
    }

    var actionUrl = url || URLUtils.url('Stores-FindStores', 'showMap', showMap).toString();
    var apiKey = Site.getCurrent().getCustomPreferenceValue('mapAPI');

    var stores = new StoresModel(storeMgrResult.keySet(), searchKey, resolvedRadius, actionUrl, apiKey);

    return stores;
}

function saveStoreAddressInShipment (pickupShipment) {
    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
    var StoreMgr = require('dw/catalog/StoreMgr');
    var store = session.custom.storeId ? StoreMgr.getStore(session.custom.storeId) : null;
    if (store) {
        var storeName = store.name ? store.name.trim() : '';
        var fname = storeName.indexOf(' ') > 0 ? storeName.slice(0, storeName.indexOf(' ')) : storeName;
        var lname = storeName.indexOf(' ') > 0 ? storeName.slice(storeName.indexOf(' ') + 1) : '-';
        var storeAddress = {
            firstName: fname || '',
            lastName: lname || '',
            address1: store.address1 || '',
            address2: store.address2 || '',
            city: store.city || '',
            postalCode: store.postalCode || '',
            stateCode: store.stateCode || '',
            countryCode: store.countryCode || '',
            phone: store.phone || ''
        };
        COHelpers.copyCustomerAddressToShipment(storeAddress, pickupShipment);
    }
}

function saveDefaultShipment (req) {
    var Transaction = require('dw/system/Transaction');
    var BasketMgr = require('dw/order/BasketMgr');    
    var ShippingMgr = require('dw/order/ShippingMgr');
    var shippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
    var basket = BasketMgr.getCurrentBasket();
    Transaction.wrap(function () {
        var shipment = basket.defaultShipment;
        var defaultShippingMethod = ShippingMgr.getDefaultShippingMethod();
        var shippingMethodID = defaultShippingMethod.ID;
        shippingHelper.selectShippingMethod(shipment, shippingMethodID);
        shipment.custom.fromStoreId = null;
        //Clearing the shipping address from default shipment
        shipment.createShippingAddress();
        // only true if customer is registered save customer's default address in default shipment
        if (req.currentCustomer && req.currentCustomer.addressBook && req.currentCustomer.addressBook.preferredAddress) {
            COHelpers.copyCustomerAddressToShipment(req.currentCustomer.addressBook.preferredAddress, shipment);
        }
    });
}

function saveStoreInformation (pickupShipment, req) {
    var Transaction = require('dw/system/Transaction');
    var BasketMgr = require('dw/order/BasketMgr');    
    var ProductInventoryMgr = require('dw/catalog/ProductInventoryMgr');
    var collections = require('*/cartridge/scripts/util/collections');
    var shippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
    var StoreMgr = require('dw/catalog/StoreMgr');
    var basket = BasketMgr.getCurrentBasket();
    var productLineItems = basket ? basket.productLineItems: '';
    var store = null;
    var storeId = null;
    var mInventoryList = null;
    var mInventoryListID = null;
    var productStoreInventory = null;
    var currentCurrency = session.currency.currencyCode;
    var storePickupID = getStorePickupMethodID(currentCurrency);
    if (session.custom.storeId) {
        store = StoreMgr.getStore(session.custom.storeId);
        collections.forEach(productLineItems, function (pli) {
            if (pli.custom.fromStoreId && pli.custom.fromStoreId != null) {
                storeId = store ? store.ID : null;
                mInventoryList = (store && store.custom.inventoryListId) ? ProductInventoryMgr.getInventoryList(store.custom.inventoryListId) : null;
                mInventoryListID = mInventoryList ? mInventoryList.ID : null;
                productStoreInventory = (mInventoryList && mInventoryList.getRecord(pli.productID)) ? mInventoryList.getRecord(pli.productID).stockLevel.value : null;
                Transaction.wrap(function () {
                    if (mInventoryList == null || mInventoryListID == null || !productStoreInventory || productStoreInventory < pli.quantity.value) {
                        storeId = null;
                        pli.setShipment(basket.defaultShipment);
                    } else {
                        if (!pickupShipment) {
                            Transaction.wrap(function () {
                                pickupShipment = basket.createShipment('pickupInStore');
                                shippingHelper.selectShippingMethod(pickupShipment, storePickupID);
                                pickupShipment.custom.fromStoreId = session.custom.storeId;
                                saveDefaultShipment(req);
                            });
                            saveStoreAddressInShipment(pickupShipment);
                            if (pickupShipment.shippingAddress && pickupShipment.UUID) {
                                req.session.privacyCache.set(pickupShipment.UUID, 'valid');
                            }
                        }
                        pli.setShipment(pickupShipment);
                    }
                    pli.custom.fromStoreId = storeId;
                    pli.productInventoryList = mInventoryList;
                    pli.productInventoryListID = mInventoryListID;
                });
            }
        });
    }
}

function getProductStoreInventory(apiProduct) {
    if (!apiProduct) return null;
    var StoreMgr = require('dw/catalog/StoreMgr');
    var Site = require('dw/system/Site');
    var ProductInventoryMgr = require('dw/catalog/ProductInventoryMgr');
    var Logger = require('dw/system/Logger');
    var productStoreInventory = null;
    try {
        var isPickupInStoreEnabled = Site.getCurrent().getCustomPreferenceValue('enableStorePickUp');
        if (isPickupInStoreEnabled) {
            if (session.custom.storeId) {
                var store = StoreMgr.getStore(session.custom.storeId);
                var inventoryList = store && store.custom.inventoryListId ? ProductInventoryMgr.getInventoryList(store.custom.inventoryListId) : null;
                var inventoryRecord = inventoryList && inventoryList.getRecord(apiProduct.ID) || null;
                productStoreInventory =   inventoryRecord ? inventoryRecord.stockLevel.value : null;
            }
        }

    } catch (error) {
        Logger.error("productStoreInventory.js. Error- {0}. Stack-{1}", error.message, error.stack);
    }
    return productStoreInventory;
}


/**
 * Get Store Pickup Shipping Method ID based on current currency and 'storePickupEnabled' flag.
*
* @param {String} currentCurrency - The current currency to filter the shipping methods by.
* @returns {String|null} - The ID of the store pickup shipping method, or null if not found.
*/
function getStorePickupMethodID(currentCurrency) {
    var ShippingMgr = require('dw/order/ShippingMgr');
    var storePickupID = null;
    var allShippingMethods = ShippingMgr.getAllShippingMethods();

    // Loop through available shipping methods
    allShippingMethods.toArray().forEach(function (shippingMethod) {
        if (shippingMethod.currencyCode === currentCurrency && 'storePickupEnabled' in shippingMethod.custom && shippingMethod.custom.storePickupEnabled) {
            storePickupID = shippingMethod.ID;
        }
    });

    return storePickupID;
}

module.exports = {
    saveStoreAddressInShipment: saveStoreAddressInShipment,
    getProductStoreInventory: getProductStoreInventory,
    saveDefaultShipment: saveDefaultShipment,
    saveStoreInformation: saveStoreInformation,
    getStores: getStores,
    getStorePickupMethodID: getStorePickupMethodID
};

Object.keys(base).forEach(function (prop) {
    // eslint-disable-next-line no-prototype-builtins
    if (!module.exports.hasOwnProperty(prop)) {
        module.exports[prop] = base[prop];
    }
});

