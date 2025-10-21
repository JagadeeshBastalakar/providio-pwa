'use strict';

var server = require('server');
server.extend(module.superModule);

var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');

/**
 * This route is used to get the couruier services based upon the zipcode change
 * shipRocket feature
*/
server.get('GetShipRocketRates', function (req, res, next) {
    var data = {};
    if (corePreferences.getPreference('shipRocketEnable')) {
        var zipCode = req.querystring.zipcode;
        var shiprocketHelper = require('*/cartridge/scripts/helpers/shiprocketHelper');
        var result = shiprocketHelper.getShippingRates(zipCode,req);      
        var renderTemplateHelper = require('*/cartridge/scripts/renderTemplateHelper');
        var context = {
            shiprocketRates: result.sortedRates,
            shipRocketCourierName: result.shipRocketCourierName
        };
        var template = 'checkout/shipping/updatedShippingmethods';
    
        var totals = result.orderModel.totals;
        data.totals = totals;
        data.renderedShippingMethods = renderTemplateHelper.getRenderedHtml(context, template);
    }
    res.json(data);
    return next();
});

/**
 * This route is extended to handle the initial load of the courier services 
 * shipRocket feature
*/
server.append('Begin', function (req, res, next) {
    if (corePreferences.getPreference('shipRocketEnable')) {
        var shiprocketHelper = require('*/cartridge/scripts/helpers/shiprocketHelper');
        var viewData = res.getViewData();
        var zipCode = corePreferences.getPreference('shipRocketDeliveryZipCode');
        var result = shiprocketHelper.getShippingRates(zipCode,req);
        var totals = result.orderModel.totals;
        viewData.shiprocketRates = result.sortedRates;
        viewData.shipRocketCourierName = result.shipRocketCourierName;
        viewData.order = result.orderModel;
        viewData.order.totals = totals;
        res.setViewData(viewData);
    }
    return next();
});

/**
 * This route is to update the basket totals when there is a change in the courier service
 * shipRocket feature
*/
server.get('UpdateBasketTotals', function (req, res, next){
    var shippingCost = req.querystring.shippingCost;
    var selectedCourier = req.querystring.selectedCourier;
    var data = {};
    if (corePreferences.getPreference('shipRocketEnable')) {
        var BasketMgr = require('dw/order/BasketMgr');
        var shippingMgr = require('dw/order/ShippingMgr');
        var collections = require('*/cartridge/scripts/util/collections');
        var Transaction = require('dw/system/Transaction');
        var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
        var ShippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
        var Locale = require('dw/util/Locale');
        var currentCustomer = req.currentCustomer.raw;
        var currentLocale = Locale.getLocale(req.locale.id);
        var OrderModel = require('*/cartridge/models/order');
        var currentBasket = BasketMgr.getCurrentBasket();
        var method = shippingMgr.getDefaultShippingMethod();
        // Apply placeholder shipping method
        var shippingMethods = shippingMgr.getAllShippingMethods();
        collections.forEach(shippingMethods,function(shippingMethod){
            if(selectedCourier.includes(shippingMethod.displayName)) {
                method = shippingMethod;
                return;
            }
        });
        Transaction.wrap(function () {
            currentBasket.defaultShipment.setShippingMethod(method);
            ShippingHelper.selectShippingMethod(currentBasket.defaultShipment, method.ID);
        });
        Transaction.wrap(function () {
            currentBasket.custom.shipRocketCost = shippingCost;
            currentBasket.custom.shipRocketCourierName = selectedCourier;
            COHelpers.recalculateBasket(currentBasket);
        });
        if (currentBasket.shipments.length <= 1) {
            req.session.privacyCache.set('usingMultiShipping', false);
        }
        var usingMultiShipping = req.session.privacyCache.get('usingMultiShipping');
        var orderModel = new OrderModel(
            currentBasket,
            {
                customer: currentCustomer,
                usingMultiShipping: usingMultiShipping,
                shippable: true,
                countryCode: currentLocale.country,
                containerView: 'basket'
            }
        );
        var totals = orderModel.totals;
        data.totals = totals;
    }    
    res.json(data);
    return next();
});

module.exports = server.exports();