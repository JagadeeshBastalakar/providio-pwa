'use strict';

var server = require('server');
server.extend(module.superModule);

var pageMetaData = require('*/cartridge/scripts/middleware/pageMetaData');

/**
 * giftCertificate : To show the Quantity of GCLineItem in cart and minicart
 */
function updateGCQuantity(req, res, next) {
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
    var isGiftCertEnabled = corePreferences.getPreference('isGiftCertEnabled');
    if (isGiftCertEnabled) {
        var BasketMgr = require('dw/order/BasketMgr');
        var currentBasket = BasketMgr.getCurrentBasket();
        if (currentBasket && currentBasket.giftCertificateLineItems.size() > 0) {
            var numItems = currentBasket.productQuantityTotal;
            numItems += currentBasket.giftCertificateLineItems.size();
            res.setViewData({
                numItems: numItems,
                quantityTotal: numItems
            });
        }
    }

    next();
}

/**
 * Extended these routes for:
 * giftCertificate : To show the Total Items [ProductlineItem + GclineItem ] in Cart Page.
 */
server.append('Show', updateGCQuantity);
server.append('MiniCart', updateGCQuantity);
server.append('UpdateQuantity', updateGCQuantity);

/**
 * Hide or Show express paymentMethods in cart and miniCart
 */
function enableExpressPaymentOptions(customer, currentBasket) {
    var paymentOptions = {
        showExpressPaymentOptions: true,
        autoShip: false
    };
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
    var subscriptionProvider = corePreferences.getPreference('subscriptionProvider');
    var enableOrderGrooveSubscription = corePreferences.getPreference('OrderGrooveEnable');
    var enableSalesforceSubscription = corePreferences.getPreference('enableSalesforceSubscription');

    if (subscriptionProvider && subscriptionProvider.value === 'ordergroove' && enableOrderGrooveSubscription) {
        var HookMgr = require('dw/system/HookMgr');
        if (HookMgr.hasHook('ordergroove.customer') === true) {
            var autoShip;
            var OrderGrooveLegacyOffer = corePreferences.getPreference('OrderGrooveLegacyOffer');

            if (OrderGrooveLegacyOffer === null || OrderGrooveLegacyOffer === true) {
                var cookies = req.httpHeaders.cookie;
                autoShip = HookMgr.callHook('ordergroove.customer', 'isAutoShip', cookies);
            } else {
                autoShip = HookMgr.callHook('ordergroove.customer', 'isNewAutoShip', currentBasket);
            }
            paymentOptions.autoShip = autoShip;
            if (!customer.authenticated && autoShip) {
                paymentOptions.showExpressPaymentOptions = false; // skipping express payments in miniCart
            }
        }
    } else if (subscriptionProvider && subscriptionProvider.value === 'salesforce' && enableSalesforceSubscription) {
        paymentOptions.showExpressPaymentOptions = false; // skipping express payments in miniCart
    }

    return paymentOptions;
}

/**
 * This route is extended to handle:
 * ordergroove
 * buyNow feature
 * Bopis feature
 */
server.prepend('Show', function (req, res, next) {
    var BasketMgr = require('dw/order/BasketMgr');
    var Site = require('dw/system/Site');
    var Transaction = require('dw/system/Transaction');
    var pageMetaHelper = require('*/cartridge/scripts/helpers/pageMetaHelper');
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');

    var basket = BasketMgr.getCurrentBasket();
    var customer = req.currentCustomer.raw;
    var viewData = res.getViewData();

    // set page title
    pageMetaHelper.setPageMetaTags(req.pageMetaData, Site.current);

    // delete session data
    delete session.custom.SkipTaxCalculation;

    // subscription changes
    var paymentOptions = enableExpressPaymentOptions(customer, basket);
    viewData.showExpressPaymentOptions = paymentOptions.showExpressPaymentOptions;
    viewData.autoShip = paymentOptions.autoShip;

    // Bopis implementation STARTS
    var isPickupInStoreEnabled = corePreferences.getPreference('enableStorePickUp');
    var isMultiShippingEnabled = corePreferences.getPreference('enableMultiShipping');
    if (isPickupInStoreEnabled) {
        var StoreMgr = require('dw/catalog/StoreMgr');
        var ShippingMgr = require('dw/order/ShippingMgr');
        var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');
        var collections = require('*/cartridge/scripts/util/collections');
        var shippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
        var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');

        var allProductLineItems = basket ? basket.allProductLineItems : [];
        var basketHasOnlyGiftCertItems = COHelpers.basketHasOnlyGiftCertItems(basket);
        // skip the bopis shipment if basket contains only GC Items
        if (basketHasOnlyGiftCertItems) {
            return next();
        }
        var currentCurrency = session.currency.currencyCode;
        var storePickupID = storeHelpers.getStorePickupMethodID(currentCurrency);

        if (isMultiShippingEnabled && isPickupInStoreEnabled && basket) {
            var shipment = basket.defaultShipment;
            var pickupShipment = basket.getShipment('pickupInStore')
            if (pickupShipment) {
                Transaction.wrap(function () {
                    shippingHelper.selectShippingMethod(pickupShipment, storePickupID);
                    pickupShipment.custom.fromStoreId = session.custom.storeId;
                });
                storeHelpers.saveStoreAddressInShipment(pickupShipment);
                if (pickupShipment.shippingAddress && pickupShipment.UUID) {
                    req.session.privacyCache.set(pickupShipment.UUID, 'valid');
                }
            }
            storeHelpers.saveStoreInformation(pickupShipment, req);
            var defaultShippingMethod = ShippingMgr.getDefaultShippingMethod();
            if (corePreferences.getPreference('shipRocketEnable')) {
                defaultShippingMethod = basket.defaultShipment.shippingMethod;
            }
            var shippingMethodID = defaultShippingMethod.ID;
            var disableShippingMethodField = '';
            var pickUpInStore = allProductLineItems.length > 0;
            var store = null;
            if (session.custom.storeId) {
                store = StoreMgr.getStore(session.custom.storeId);
            }
            collections.forEach(allProductLineItems, function (pli) {
                if (!session.custom.storeId || !(pli.custom.fromStoreId) || (pli.custom.fromStoreId != session.custom.storeId)) {
                    pickUpInStore = false;
                    return;
                }
            });
            if (pickUpInStore) {
                shippingMethodID = storePickupID;
                disableShippingMethodField = 'disabled';
            } else {
                shippingMethodID = defaultShippingMethod.ID;
                Transaction.wrap(function () {
                    shippingHelper.selectShippingMethod(shipment, shippingMethodID);
                });
            }
            viewData.disableShippingMethodField = disableShippingMethodField;
            viewData.pickUpInStore = pickUpInStore;
            viewData.store = store;

        } else if (isPickupInStoreEnabled && basket) {
            var store;
            if (session.custom.storeId) {
                store = StoreMgr.getStore(session.custom.storeId);
            }
            viewData.store = store;
            var shipment = basket.defaultShipment;
            var defaultShippingMethod = ShippingMgr.getDefaultShippingMethod();
            if (corePreferences.getPreference('shipRocketEnable')) {
                defaultShippingMethod = basket.defaultShipment.shippingMethod;
            }
            var disableShippingMethodField = '';
            var shippingMethodID = defaultShippingMethod.ID;
            var pickUpInStore = allProductLineItems.length > 0;
            collections.forEach(allProductLineItems, function (pli) {
                if (!session.custom.storeId || !(pli.custom.fromStoreId) || (pli.custom.fromStoreId != session.custom.storeId)) {
                    pickUpInStore = false;
                }
            });
            if (pickUpInStore) {
                shippingMethodID = storePickupID;
                disableShippingMethodField = 'disabled';
            } else {
                shippingMethodID = defaultShippingMethod.ID;
            }
            Transaction.wrap(function () {
                shippingHelper.selectShippingMethod(shipment, shippingMethodID);
            });
            viewData.disableShippingMethodField = disableShippingMethodField;
        }
        viewData.enableStorePickUp = isPickupInStoreEnabled;
        viewData.pickUpInStore = pickUpInStore;
        viewData.storePickupID = storePickupID;
    }
    // Bopis implementation ENDS

    res.setViewData(viewData);

    return next();
}, pageMetaData.computedPageMetaData);

/**
 * Extended this route for:
 * subscription management : Both ordergroove & salesforce
 * BrainTree PayPal : copying shippingAddress from user saved address
 */
server.prepend('MiniCartShow', function (req, res, next) {
    var BasketMgr = require('dw/order/BasketMgr');

    var viewData = res.getViewData();
    var currentBasket = BasketMgr.getCurrentOrNewBasket();
    var customer = req.currentCustomer.raw;
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
    var paymentProvider = corePreferences.getPreference('paymentProvider');

    if (customer.authenticated && paymentProvider && paymentProvider.value === 'braintree') {
        var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
        var cartAddress = customer && customer.getAddressBook() && customer.getAddressBook().getPreferredAddress();
        if (cartAddress && !currentBasket.defaultShipment.shippingAddress) {
            var shippingData = {
                address: cartAddress
            };
            COHelpers.copyShippingAddressToShipment(shippingData, currentBasket.defaultShipment);
        }
    }

    // delete session data of tax calculation
    delete session.custom.SkipTaxCalculation;

    // hide or show express payment options
    var paymentOptions = enableExpressPaymentOptions(customer, currentBasket);
    viewData.showExpressPaymentOptions = paymentOptions.showExpressPaymentOptions;
    viewData.autoShip = paymentOptions.autoShip;
    res.setViewData(viewData);

    return next();
});

/**
 * This route is extended to handle:
 * Bopis feature
*/
server.append('EditProductLineItem', function (req, res, next) {
    var Site = require('dw/system/Site');
    // Bopis implementation STARTS
    var isPickupInStoreEnabled = Site.getCurrent().getCustomPreferenceValue('enableStorePickUp');
    if (isPickupInStoreEnabled) {
        var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');
        var viewData = res.getViewData();
        if (!viewData.error && !viewData.errorMessage) {
            var ProductMgr = require('dw/catalog/ProductMgr');
            var pid = viewData.newProductId || null;
            var product = pid ? ProductMgr.getProduct(pid) : null;
            viewData.productStoreInventory = product ? storeHelpers.getProductStoreInventory(product) : 0;
            res.setViewData(viewData);
        }
    }
    // Bopis implementation ENDS

    return next();
});

/**
 * This route is extended to handle:
 * Bopis feature
*/
server.prepend('AddProduct', function (req, res, next) {
    var cartHelper = require('*/cartridge/scripts/cart/cartHelpers');
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');

    // Bopis implementation STARTS
    var isPickupInStoreEnabled = corePreferences.getPreference('enableStorePickUp');
    var storeId = req.form.storeId ? req.form.storeId : null;
    if (isPickupInStoreEnabled && storeId) {
        var Resource = require('dw/web/Resource');
        var ProductMgr = require('dw/catalog/ProductMgr');
        var productId = req.form.pid;
        var result = cartHelper.getBopisInverntory(storeId, productId);
        var product = ProductMgr.getProduct(productId);
        if (result && result.productStoreInventory < 1 || result.productStoreInventory == null) {
            res.json({
                error: true,
                message: Resource.msgf('error.alert.selected.quantity.cannot.be.added.for', 'product', null, productStoreInventory || 0, product && product.name || '')
            });
            this.emit('route:Complete', req, res);
            return null;
        }
    }
    // Bopis implementation ENDS

    // skipping tax calculation while adding product
    session.custom.SkipTaxCalculation = true;

    next();
});

/**
 * This route is extended to handle:
 * 1.Bopis feature - To Update The Total Quantity when We are Adding GCLineItem with ProductLineItem
*/
server.append('AddProduct', updateGCQuantity, function (req, res, next) {
    // Bopis implementation STARTS
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
    var isPickupInStoreEnabled = corePreferences.getPreference('enableStorePickUp');
    var storeId = req.form.storeId ? req.form.storeId : null;

    if (isPickupInStoreEnabled && storeId) {
        var Transaction = require('dw/system/Transaction');
        var BasketMgr = require('dw/order/BasketMgr');
        var ShippingMgr = require('dw/order/ShippingMgr');
        var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');
        var shippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
        var cartHelper = require('*/cartridge/scripts/cart/cartHelpers');

        var productId = req.form.pid;
        var quantityPDP = req.form.quantityPDP ? req.form.quantityPDP : 1;
        var currentBasket = BasketMgr.getCurrentOrNewBasket();
        var productLineItems = currentBasket ? currentBasket.productLineItems : [];
        var defaultShippingMethod = ShippingMgr.getDefaultShippingMethod();
        var defaultShippingMethodID = defaultShippingMethod.ID;
        var isMultiShippingEnabled = corePreferences.getPreference('enableMultiShipping');

        if (isMultiShippingEnabled && isPickupInStoreEnabled) {
            var pickupShipment = currentBasket.getShipment('pickupInStore');
            var currentCurrency = session.currency.currencyCode;
            var storePickupID = storeHelpers.getStorePickupMethodID(currentCurrency);
            if (!pickupShipment) {
                Transaction.wrap(function () {
                    pickupShipment = currentBasket.createShipment('pickupInStore');
                    shippingHelper.selectShippingMethod(pickupShipment, storePickupID);
                    pickupShipment.custom.fromStoreId = session.custom.storeId;
                });
                storeHelpers.saveStoreAddressInShipment(pickupShipment);
                storeHelpers.saveDefaultShipment(req);
            }
            if (pickupShipment.shippingAddress && pickupShipment.UUID) {
                req.session.privacyCache.set(pickupShipment.UUID, 'valid');
            }
            var result = cartHelper.getBopisInverntory(storeId, productId);
            if (result && result.productStoreInventory < 1 || result.productStoreInventory == null) {
                storeId = null;
            }
            cartHelper.bopisShipment(productLineItems, productId, pickupShipment, currentBasket, defaultShippingMethodID, quantityPDP, storeId, result);
        } else if (isPickupInStoreEnabled && currentBasket && productId) {
            cartHelper.setProductShipment(storeId,currentBasket, productLineItems, productId);
        }
    }
    // Bopis implementation ENDS

    return next();
});

/**
 * This route is extended to handle:
 * gift certificate feature
 * custom Quantity selector feature
 * Bopis feature
*/
server.prepend('UpdateQuantity', function (req, res, next) {
    var Transaction = require('dw/system/Transaction');
    var URLUtils = require('dw/web/URLUtils');
    var BasketMgr = require('dw/order/BasketMgr');
    var CartModel = require('*/cartridge/models/cart');
    var collections = require('*/cartridge/scripts/util/collections');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');

    var currentBasket = BasketMgr.getCurrentBasket();
    var viewData = res.getViewData();

    // custom quantity
    if (corePreferences.getPreference('enableCustomQuantitySelector')) {
        var cartHelper = require('*/cartridge/scripts/cart/cartHelpers');
        var result = cartHelper.validateCustomQuantity(req);
        if (result) {
            res.setStatusCode(500);
            res.json({
                errorMessage: result
            });
            this.emit('route:Complete', req, res);
            return;
        }
    }

    // Bopis implementation STARTS
    var isPickupInStoreEnabled = corePreferences.getPreference('enableStorePickUp');
    if (isPickupInStoreEnabled) {
        var StoreMgr = require('dw/catalog/StoreMgr');
        var Resource = require('dw/web/Resource');
        var ProductInventoryMgr = require('dw/catalog/ProductInventoryMgr');

        if (!currentBasket) {
            res.setStatusCode(500);
            res.json({
                error: true,
                redirectUrl: URLUtils.url('Cart-Show').toString()
            });

            return next();
        }

        var bonusDiscountLineItemCount = currentBasket.bonusDiscountLineItems.length;
        var productId = req.querystring.pid;
        var updateQuantity = parseInt(req.querystring.quantity, 10);
        var uuid = req.querystring.uuid;
        var productLineItems = currentBasket.productLineItems;
        var matchingLineItem = collections.find(productLineItems, function (item) {
            return item.productID === productId && item.UUID === uuid;
        });

        viewData.canBeOrdered = false;
        if (matchingLineItem && (matchingLineItem.product && !matchingLineItem.product.isBundle()) && session.custom.storeId) {
            var store = session.custom.storeId ? StoreMgr.getStore(session.custom.storeId) : null;
            var mInventoryList = (store && store.custom.inventoryListId) ? ProductInventoryMgr.getInventoryList(store.custom.inventoryListId) : null;
            var productStoreInventoryRec = mInventoryList && mInventoryList.getRecord(matchingLineItem.productID);

            if (productStoreInventoryRec && productStoreInventoryRec.stockLevel.value >= updateQuantity) {
                viewData.canBeOrdered = true;
            } else {
                viewData.canBeOrdered = false;
            }
        }

        if (session.custom.storeId && matchingLineItem && (matchingLineItem.product && !matchingLineItem.product.isBundle()) && matchingLineItem.custom.fromStoreId && matchingLineItem.custom.fromStoreId == session.custom.storeId && !viewData.canBeOrdered) {
            res.setStatusCode(500);
            res.json({
                errorMessage: Resource.msg('error.cannot.update.product.quantity', 'cart', null)
            });
            this.emit('route:Complete', req, res);
            return null;
        } else if (session.custom.storeId && matchingLineItem && (matchingLineItem.product && !matchingLineItem.product.isBundle()) && matchingLineItem.custom.fromStoreId && matchingLineItem.custom.fromStoreId == session.custom.storeId && viewData.canBeOrdered) {
            Transaction.wrap(function () {
                matchingLineItem.setQuantityValue(updateQuantity);

                var previousBounsDiscountLineItems = collections.map(currentBasket.bonusDiscountLineItems, function (bonusDiscountLineItem) {
                    return bonusDiscountLineItem.UUID;
                });

                basketCalculationHelpers.calculateTotals(currentBasket);
                if (currentBasket.bonusDiscountLineItems.length > bonusDiscountLineItemCount) {
                    var prevItems = JSON.stringify(previousBounsDiscountLineItems);

                    collections.forEach(currentBasket.bonusDiscountLineItems, function (bonusDiscountLineItem) {
                        if (prevItems.indexOf(bonusDiscountLineItem.UUID) < 0) {
                            bonusDiscountLineItem.custom.bonusProductLineItemUUID = matchingLineItem.UUID; // eslint-disable-line no-param-reassign
                            matchingLineItem.custom.bonusProductLineItemUUID = 'bonus';
                            matchingLineItem.custom.preOrderUUID = matchingLineItem.UUID;
                        }
                    });
                }
            });
            var basketModel = new CartModel(currentBasket);
            res.json({
                basketModel: basketModel,
                canBeOrdered: viewData.canBeOrdered
            });
        }
    }
    // Bopis implementation ENDS

    return next();
});

/**
 * This route is extended to handle:
 * gift certificate feature
 * Bopis feature
*/
server.append('RemoveProductLineItem', function (req, res, next) {
    var Transaction = require('dw/system/Transaction');
    var BasketMgr = require('dw/order/BasketMgr');
    var Site = require('dw/system/Site');
    var collections = require('*/cartridge/scripts/util/collections');
    var Resource = require('dw/web/Resource');

    var currentBasket = BasketMgr.getCurrentBasket();
    var viewData = res.getViewData();

    var qpid = req.querystring.pid;
    var productLineItems = currentBasket.getAllProductLineItems(qpid);
    if (!productLineItems.length > 0) {
        viewData.productRemoveMsg = Resource.msg('cart.product.removed', 'checkout', null);
    }

    // Bopis implementation STARTS
    var isPickupInStoreEnabled = Site.getCurrent().getCustomPreferenceValue('enableStorePickUp');
    if (isPickupInStoreEnabled) {
        var ShippingMgr = require('dw/order/ShippingMgr');
        var shippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
        var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');

        var allProductLineItems = currentBasket ? currentBasket.productLineItems : [];
        var shipment = currentBasket.defaultShipment;
        var pickUpInStore = allProductLineItems.length > 0;
        var defaultShippingMethod = ShippingMgr.getDefaultShippingMethod();
        var shippingMethodID = defaultShippingMethod.ID;

        collections.forEach(allProductLineItems, function (pli) {
            if (!session.custom.storeId || !(pli.custom.fromStoreId) || (pli.custom.fromStoreId != session.custom.storeId)) {
                pickUpInStore = false;
            }
        });
        var currentCurrency = session.currency.currencyCode;
        var storePickupID = storeHelpers.getStorePickupMethodID(currentCurrency);
        if (pickUpInStore) {
            shippingMethodID = storePickupID;
        }

        Transaction.wrap(function () {
            shippingHelper.selectShippingMethod(shipment, shippingMethodID);
        });

        viewData.pickUpInStore = pickUpInStore;
        viewData.shippingMethodID = shippingMethodID;
        viewData.storePickupID = storePickupID;
    }
    // Bopis implementation ENDS

    // Clearing paymentInstrument whenever user applies gift card & come back to cart page and remove all product from Cart.
    if(!currentBasket.productLineItems.length > 0 && currentBasket.giftCertificatePaymentInstruments.length > 0  ) {
        var paymentInstruments = currentBasket.getPaymentInstruments();
        collections.forEach(paymentInstruments, function (paymentInstrument) {
            Transaction.wrap(function () {
                currentBasket.removePaymentInstrument(paymentInstrument);
            });
        });
    }

    res.setViewData(viewData);

    return next();
});

module.exports = server.exports();
