'use strict';

var server = require('server');
var page = module.superModule;
server.extend(page);

var gpayHelpers = require('*/cartridge/scripts/helpers/gpayHelpers');

/**
 * Product-Show : The endpoint is extended to get the Google Payments Client information.
 */
server.prepend('Show', function (req, res, next) {
    var viewData = res.getViewData();
    viewData.googlePaymentsConfig = JSON.stringify(gpayHelpers.getGooglePaymentsClient());
    res.setViewData(viewData);

    next();
});

/**
 * Product-ShowQuickView: This endpoint is extended to get the Google Payments Client information.
 */
server.prepend('ShowQuickView', function (req, res, next) {
    var gpayHelpers = require('*/cartridge/scripts/helpers/gpayHelpers');
    var viewData = res.getViewData();
    viewData.googlePaymentsConfig = JSON.stringify(gpayHelpers.getGooglePaymentsClient());
    res.setViewData(viewData);

    next();
});

/**
 * Product-ClearBasket: This endpoint is used to remove the PLI's from the existing basket and add the new product.
 */
server.post('ClearBasket', function (req, res, next) {
    var removedProductsInfo = gpayHelpers.removeExistingProductsFromCart(req);
    res.json(removedProductsInfo);

    next();
});

/**
 * Product-ShippingMethods: This endpoint is used to fetch the list of applicable shipping methods and it's cost.
 */
server.get('ShippingMethods', function (req, res, next) {
    var BasketMgr = require('dw/order/BasketMgr');
    var TotalsModel = require('*/cartridge/models/totals');
    var Logger = require('dw/system/Logger');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var shippingMethodID = req.querystring['shippingOptionData[id]'];
    var currentBasket = BasketMgr.getCurrentBasket();
    var defaultShippingMethodID = currentBasket.defaultShipment.shippingMethodID;
    gpayHelpers.setShippingMethodID(currentBasket, shippingMethodID);

    var shippingData = gpayHelpers.setShippingAddress(currentBasket, req);
    try {
        basketCalculationHelpers.calculateTotals(currentBasket);
    } catch (error) {
        Logger.error('error calculate basket while updating shipping methods' + error.message + ',' + error.stack);
    }
    var shippingOptionsAndCost = gpayHelpers.getShippingOptionsAndCost(shippingData[0], currentBasket, defaultShippingMethodID);
    var totalsModel = new TotalsModel(currentBasket);
    var totalDiscount = totalsModel.orderLevelDiscountTotal.value; //+ totalsModel.shippingLevelDiscountTotal.value;
    shippingOptionsAndCost.totalDiscount = totalDiscount.toString();
    shippingOptionsAndCost.grandTotalValue = totalsModel.grandTotalValue.toString();

    var orderData = {};
    orderData.shipmentsData = shippingOptionsAndCost;
    res.json({
        pdpOrderData: orderData
    });

    next();
});

/**
 * Product-AddProductsToCart: This endpoint used When user cancels the GPay Payment sheet, empty the Google basket and retain old basket.
 */
server.post('AddProductsToCart', function (req, res, next) {
    var BasketMgr = require('dw/order/BasketMgr');
    var Transaction = require('dw/system/Transaction');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var Logger = require('dw/system/Logger');

    // empty the GPay basket when user cancelled the Payment sheet or error occurs GPay sheet Load.
    var currentBasket = BasketMgr.getCurrentBasket();
    if (currentBasket) {
        var productLineItems = currentBasket.getAllProductLineItems();
        if (productLineItems.length > 0) {
            try {
                Transaction.wrap(function () {
                    for (var i = 0; i < productLineItems.length; i++) {
                        currentBasket.removeProductLineItem(productLineItems[i]);
                    }
                    currentBasket.getDefaultShipment().setShippingMethod(null);
                    basketCalculationHelpers.calculateTotals(currentBasket);
                });
            } catch (e) {
                Logger.error('Unable to remove the Selected product from the cart ' + e.message);
            }
        }
    }

    // After emptying the basket, retain old cart products.
    var retainOldBasket = gpayHelpers.retainOldBasket(req);
    if (retainOldBasket.error) {
        Logger.error('Unable to retain the Old Basket ' + retainOldBasket.message);
    }
    res.json(retainOldBasket);

    next();
});

module.exports = server.exports();