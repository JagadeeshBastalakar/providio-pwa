'use strict';

var server = require('server');
server.extend(module.superModule);

/**
 * Stores-GetStoreName : The Stores-GetStoreName route is used to display the stores Names.
*/
server.get('GetStoreName', function (req, res, next) {
    res.render('storeLocator/headerStoreName');

    next();
});

/**
 * Stores-SelectedStoreDetails : The Stores-SelectedStoreDetails route is used to the Select the Store.
*/
server.get('SelectedStoreDetails', function (req, res, next) {
    var StoreMgr = require('dw/catalog/StoreMgr');
    var StoreModel = require('*/cartridge/models/store');

    var storeId = session.custom.storeId;
    var storeObject = storeId ? StoreMgr.getStore(storeId) : null;
    var store = storeObject ? new StoreModel(storeObject) : null;

    res.render('storeLocator/selectedStoreDetails', {store: store});

    next();
});

/**
 * Stores-SelectStore : The Stores-SelectStore route is used to the Selected the Store.
*/
server.post('SelectStore', function (req, res, next) {
    var StoreMgr = require('dw/catalog/StoreMgr');
    var ProductMgr = require('dw/catalog/ProductMgr');
    var ProductInventoryMgr = require('dw/catalog/ProductInventoryMgr');
    var StoreModel = require('*/cartridge/models/store');

    var store = StoreMgr.getStore(req.form.storeID);
    session.custom.storeId = req.form.storeID;
    session.custom.storeName = store.name;
    var storeDetails = new StoreModel(store);
    var productInventory;
    var productStoreInventory;
    if (req.form.pid) {
        var pid = req.form.pid;
        var inventoryList = ProductInventoryMgr.getInventoryList(store.custom.inventoryListId);
        productStoreInventory =  inventoryList && inventoryList.getRecord(pid) ? inventoryList.getRecord(pid).stockLevel.value : null;
        var product = ProductMgr.getProduct(pid);
        productInventory = (product && product.availabilityModel && product.availabilityModel.inventoryRecord && product.availabilityModel.inventoryRecord.ATS) ? product.availabilityModel.inventoryRecord.ATS.value : null;
    }

    res.json({
        error: false,
        store: storeDetails,
        storeName: session.custom.storeName,
        productInventory: productInventory,
        productStoreInventory: productStoreInventory
    });

    next();
});

/**
 * This route is extended to handle:
 * Bopis feature
*/
if (require('dw/system/Site').getCurrent().getCustomPreferenceValue('enableStorePickUp')) {
    var cache = require('*/cartridge/scripts/middleware/cache');
    server.replace('GetStoreById', server.middleware.include, cache.applyDefaultCache, function (req, res, next) {
        var StoreMgr = require('dw/catalog/StoreMgr');
        var BasketMgr = require('dw/order/BasketMgr');
        var StoreModel = require('*/cartridge/models/store');

        var currentBasket = BasketMgr.getCurrentOrNewBasket();
        var store;
        if (req.querystring.storeId || session.custom.storeId) {
            var storeId = req.querystring.storeId ? req.querystring.storeId : session.custom.storeId;
            var storeObject = StoreMgr.getStore(storeId);
            store = new StoreModel(storeObject);
        }
        res.render('store/storeDetails', store);

        next();
    });
}

/**
 * This route is extended to handle:
 * Bopis feature
*/
if (require('dw/system/Site').getCurrent().getCustomPreferenceValue('enableStorePickUp')) {
    var cache = require('*/cartridge/scripts/middleware/cache');
    var consentTracking = require('*/cartridge/scripts/middleware/consentTracking');

    server.replace('Find', server.middleware.https, cache.applyDefaultCache, consentTracking.consent, function (req, res, next) {
        var StoreMgr = require('dw/catalog/StoreMgr');
        var StoreModel = require('*/cartridge/models/store');
        var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');

        var radius = req.querystring.radius;
        var postalCode = req.querystring.postalCode;
        var city = req.querystring.city;
        var lat = req.querystring.lat;
        var long = req.querystring.long;
        var showMap = req.querystring.showMap || false;
        var horizontalView = req.querystring.horizontalView || false;
        var isForm = req.querystring.isForm || false;
        var isFindInStoreModal = req.querystring.isFindInStoreModal || false;
        var stores = storeHelpers.getStores(radius, postalCode, city, lat, long, req.geolocation, showMap);
        var storeId = session.custom.storeId;
        var storeObject = storeId ? StoreMgr.getStore(storeId) : null;
        var selectedStore = storeObject ? new StoreModel(storeObject) : null;
        var viewData = {
            stores: stores,
            store: selectedStore,
            horizontalView: horizontalView,
            isForm: isForm,
            isFindInStoreModal: isFindInStoreModal,
            showMap: showMap
        };

        if (isFindInStoreModal) {
            res.render('storeLocator/findInStore', viewData);
        } else {
            res.render('storeLocator/storeLocator', viewData);
        }

        next();
    });
}

function buildProductListAsJson(products) {
    if (!products) {
        return null;
    }

    return products.split(',').map(function (item) {
        var properties = item.split(':');
        return { id: properties[0], quantity: properties[1] };
    });
}

/**
 * This route is extended to handle:
 * Bopis feature
*/
if (require('dw/system/Site').getCurrent().getCustomPreferenceValue('enableStorePickUp')) {
    server.replace('FindStores', function (req, res, next) {
        var renderTemplateHelper = require('*/cartridge/scripts/renderTemplateHelper');
        var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');

        var radius = req.querystring.radius;
        var postalCode = req.querystring.postalCode;
        var city = req.querystring.city;
        var lat = req.querystring.lat;
        var long = req.querystring.long;
        var showMap = req.querystring.showMap || false;
        var horizontalView = req.querystring.horizontalView || false;
        var isForm = req.querystring.isForm || false;

        var url = null;
        var products = buildProductListAsJson(req.querystring.products);

        var storesModel = storeHelpers.getStores(radius, postalCode, city, lat, long, req.geolocation, showMap, url, products);

        if (products) {
            var context = {
                stores: storesModel,
                horizontalView: horizontalView,
                isForm: isForm,
                showMap: showMap
            };

            var storesResultsHtml = storesModel.stores
                ? renderTemplateHelper.getRenderedHtml(context, 'storeLocator/storeLocatorResults')
                : null;

            storesModel.storesResultsHtml = storesResultsHtml;
        }

        res.json(storesModel);
        next();
    });
}

/**
 * Stores-SaveDeliveryDetail : The Stores-SaveDeliveryDetail endpoint to save the delivery details
*/
server.post('SaveDeliveryDetail', function (req, res, next) {
    var Transaction = require('dw/system/Transaction');
    var Site = require('dw/system/Site');
    var BasketMgr = require('dw/order/BasketMgr');
    var StoreMgr = require('dw/catalog/StoreMgr');
    var ProductInventoryMgr = require('dw/catalog/ProductInventoryMgr');
    var collections = require('*/cartridge/scripts/util/collections');
    var ShippingMgr = require('dw/order/ShippingMgr');
    var shippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
    var CartModel = require('*/cartridge/models/cart');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');

    var productId = req.form.pid;
    var storeId = req.form.storeId ? req.form.storeId : null;
    var deliveryOption = req.form.deliveryOption ? req.form.deliveryOption : null;
    var quantityPDP = req.form.quantityPDP ? req.form.quantityPDP : 1;
    var currentBasket = BasketMgr.getCurrentOrNewBasket();
    var productLineItems = currentBasket ? currentBasket.productLineItems : [];
    var isMultiShippingEnabled = Site.getCurrent().getCustomPreferenceValue('enableMultiShipping');
    if (isMultiShippingEnabled) {
        var pickupShipment = currentBasket.getShipment('pickupInStore');
        var productStoreInventory = null;
        var mInventoryList = null;
        var mInventoryListID = null;
        var currentCurrency = session.currency.currencyCode;
        var storePickupID = storeHelpers.getStorePickupMethodID(currentCurrency);
        if (storeId && session.custom.storeId) {
            var store = StoreMgr.getStore(storeId);
            mInventoryList = (store && store.custom.inventoryListId) ? ProductInventoryMgr.getInventoryList(store.custom.inventoryListId) : null;
            mInventoryListID =  mInventoryList ? mInventoryList.ID : null;
            productStoreInventory =  (mInventoryList && mInventoryList.getRecord(productId)) ? mInventoryList.getRecord(productId).stockLevel.value : null;
            if (mInventoryList == null || mInventoryListID == null || !productStoreInventory) {
                storeId = null;
            }
            if (!pickupShipment && productStoreInventory && productStoreInventory != null && productStoreInventory >= quantityPDP) {
                Transaction.wrap(function () {
                    pickupShipment = currentBasket.createShipment('pickupInStore');
                    shippingHelper.selectShippingMethod(pickupShipment, storePickupID);
                    pickupShipment.custom.fromStoreId = session.custom.storeId;
                    pickupShipment.custom.shipmentType = 'instore';
                });
                storeHelpers.saveStoreAddressInShipment(pickupShipment);
                if (pickupShipment.shippingAddress && pickupShipment.UUID) {
                    req.session.privacyCache.set(pickupShipment.UUID, 'valid');
                }
            }
        }
        collections.forEach(productLineItems, function (pli) {
            if (pli.productID === productId) {
                Transaction.wrap(function () {
                    if (productStoreInventory && productStoreInventory != null && productStoreInventory >= quantityPDP) {
                        pli.setShipment(pickupShipment);
                    } else {
                        pli.setShipment(currentBasket.defaultShipment);
                    }
                    pli.custom.fromStoreId = storeId;
                    pli.productInventoryList = mInventoryList;
                    pli.productInventoryListID = mInventoryListID;
                });
            }
        });
    } else if (currentBasket && productId) {
        var inventoryList = null;
        var inventoryListID = null;
        var shipment = currentBasket.defaultShipment;
        if (storeId) {
            var store = StoreMgr.getStore(storeId);
            inventoryList = ProductInventoryMgr.getInventoryList(store.custom.inventoryListId);
            inventoryListID =  inventoryList.ID;
        }
        collections.forEach(productLineItems, function (pli) {
            if (pli.productID === productId) {
                Transaction.wrap(function () {
                    pli.custom.fromStoreId = storeId;
                    pli.productInventoryList = inventoryList;
                    pli.productInventoryListID = inventoryListID;
                    if (storeId) {
                        shippingHelper.selectShippingMethod(shipment, storePickupID);
                    } else {
                        var defaultShippingMethod = ShippingMgr.getDefaultShippingMethod();
                        shippingHelper.selectShippingMethod(shipment, defaultShippingMethod.ID);
                    }
                });
            }
        });
    }
    Transaction.wrap(function () {
        basketCalculationHelpers.calculateTotals(currentBasket);
    });
    var basketModel = new CartModel(currentBasket);
    var maxOrderQuantity = null, uuid = null;
    basketModel.items.forEach(function (item) {
        if (item.id == productId) {
            maxOrderQuantity = item.quantityOptions.maxOrderQuantity;
            uuid = item.uuid;
        }
    });
    res.json({
        maxOrderQuantity: maxOrderQuantity,
        uuid: uuid,
        pid: productId,
        basket: basketModel,
        error: false,
        storePickupID: storePickupID
    });
    next();
});

module.exports = server.exports();
