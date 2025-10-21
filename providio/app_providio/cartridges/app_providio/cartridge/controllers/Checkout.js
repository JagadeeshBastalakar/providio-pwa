'use strict';

var server = require('server');
server.extend(module.superModule);

var pageMetaData = require('*/cartridge/scripts/middleware/pageMetaData');

/**
 * This route is extended to handle:
 * Bopis feature
 * page meta tag feature
 * multi country feature
*/
server.prepend('Begin', function (req, res, next) {
    var ShippingMgr = require('dw/order/ShippingMgr');
    var Transaction = require('dw/system/Transaction');
    var BasketMgr = require('dw/order/BasketMgr');
    var Site = require('dw/system/Site');
    var collections = require('*/cartridge/scripts/util/collections');
    var shippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
    var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');
    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
    var pageMetaHelper = require('*/cartridge/scripts/helpers/pageMetaHelper');
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');

    // set pageMeta
    pageMetaHelper.setPageMetaTags(req.pageMetaData, Site.current);

    // GC Changes Starts
    var isGiftCertEnabled = corePreferences.getPreference('isGiftCertEnabled');
    if (isGiftCertEnabled) {
        var currentBasket = BasketMgr.getCurrentBasket();
        if(currentBasket){
            // Re-calculate the payments.
            COHelpers.calculatePaymentTransaction(currentBasket);
        }
    }

    // delete session data
    delete session.custom.SkipTaxCalculation;

    var viewData = res.getViewData();
    var basket = BasketMgr.getCurrentBasket();
    var allProductLineItems = basket ? basket.allProductLineItems : '';

    // Bopis implementation STARTS
    var isPickupInStoreEnabled = corePreferences.getPreference('enableStorePickUp');
    var isMultiShippingEnabled = corePreferences.getPreference('enableMultiShipping');
    var storeId = session.custom.storeId;
    if (isPickupInStoreEnabled && storeId) {
        var URLUtils = require('dw/web/URLUtils');
        if (!basket || (basket.allProductLineItems.length == 0 && basket.giftCertificateLineItems.length == 0)) {
            res.redirect(URLUtils.url('Cart-Show'));
            return next();
        }

        // skip the bopis shipment if basket contains only GC Items
        var basketHasOnlyGiftCertItems = COHelpers.basketHasOnlyGiftCertItems(basket);
        if (basketHasOnlyGiftCertItems) {
            return next();
        }
        var currentCurrency = session.currency.currencyCode;
        var storePickupID = storeHelpers.getStorePickupMethodID(currentCurrency);
        var multiShippingStore = false;
        if (isMultiShippingEnabled && isPickupInStoreEnabled && basket) {
            var pickupShipment = basket.getShipment('pickupInStore');
            if (pickupShipment) {
                multiShippingStore = true;
                storeHelpers.saveStoreAddressInShipment(pickupShipment);
            } else if (!pickupShipment) {
                Transaction.wrap(function () {
                    pickupShipment = basket.createShipment('pickupInStore');
                    shippingHelper.selectShippingMethod(pickupShipment, storePickupID);
                    pickupShipment.custom.fromStoreId = session.custom.storeId;
                    pickupShipment.custom.shipmentType = 'instore';
                });
                storeHelpers.saveStoreAddressInShipment(pickupShipment);
            }
            storeHelpers.saveStoreInformation(pickupShipment, req);
        } else if (isPickupInStoreEnabled && basket) {
            var shipment = basket.defaultShipment;
            var defaultShippingMethod = ShippingMgr.getDefaultShippingMethod();
            var selectShippinMethodId = defaultShippingMethod.ID;
            var pickUpInStore = allProductLineItems.length > 0;
            collections.forEach(allProductLineItems, function (pli) {
                if (!session.custom.storeId || !(pli.custom.fromStoreId) || (pli.custom.fromStoreId != session.custom.storeId)) {
                    pickUpInStore = false;
                }
            });
            if (pickUpInStore) {
                selectShippinMethodId = storePickupID;
            }
            Transaction.wrap(function () {
                shippingHelper.selectShippingMethod(shipment, selectShippinMethodId);
            });
        }

        viewData.multiShippingStore = multiShippingStore;
    }
    // Bopis implementation ENDS

    /** MultiCountry implementation STARTS */
    var countriesHelpers = require('*/cartridge/scripts/helpers/countriesHelpers');
    // set state and countries options
    countriesHelpers.setCountriesAndStatesOptions(session.forms.shipping.shippingAddress.addressFields, 'shipping');
    countriesHelpers.setCountriesAndStatesOptions(session.forms.billing.addressFields, 'billing');

    // set countries codes options
    countriesHelpers.setCountryCodeOptions(session.forms.shipping.shippingAddress.addressFields, 'shipping');
    countriesHelpers.setCountryCodeOptions(session.forms.billing.addressFields, 'billing');

    // default country to be pre-selected
    viewData.defaultCountry = countriesHelpers.getDefaultCountry();
    /** MultiCountry implementation ENDS */

    res.setViewData(viewData);
    return next();
}, pageMetaData.computedPageMetaData);

/**
 * This route is extended to handle:
 * Bopis feature
 * GC Feature
*/
server.append('Begin', function (req, res, next) {
    var Locale = require('dw/util/Locale');
    var BasketMgr = require('dw/order/BasketMgr');
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
    var URLUtils = require('dw/web/URLUtils');
    var currentSite = require('dw/system/Site').getCurrent();
    var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');

    var currentBasket = BasketMgr.getCurrentBasket();
    var currentCustomer = req.currentCustomer.raw;
    var currentLocale = Locale.getLocale(req.locale.id);
    var pickupShipment = currentBasket.getShipment('pickupInStore');
    var usingMultiShipping = pickupShipment ? true : false;
    req.session.privacyCache.set('usingMultiShipping', usingMultiShipping);

    // Loop through all shipments and make sure all are valid
    var allValid = COHelpers.ensureValidShipments(currentBasket);

    var viewData = res.getViewData();
    var currentStage = viewData.currentStage;

    // Bopis implementation STARTS
    var isPickupInStoreEnabled = corePreferences.getPreference('enableStorePickUp');
    var storeId = session.custom.storeId;
    if (isPickupInStoreEnabled && storeId) {
        var OrderModel = require('*/cartridge/models/order');
        // if user clicks back button, then redirecting to cart page
        if (viewData.customer.registeredUser && currentStage === 'customer') {
            res.redirect(URLUtils.url('Cart-Show'));
            return next();
        }
        var currentCurrency = session.currency.currencyCode;
        var storePickupID = storeHelpers.getStorePickupMethodID(currentCurrency);

        var orderModel = new OrderModel(
            currentBasket,
            {
                customer: currentCustomer,
                usingMultiShipping: usingMultiShipping,
                shippable: allValid,
                countryCode: currentLocale.country,
                containerView: 'basket'
            }
        );
        viewData.order = orderModel;
        viewData.storePickupID = storePickupID
    }
    // Bopis implementation ENDS

    // GC Changes STARTS
    // If there is no ProductLineItem in Basket then the stage is redirected to Payment stage to skip Shipping.
    if (viewData.customer.registeredUser === true && (currentBasket.getProductLineItems().size() === 0 && currentBasket.giftCertificateLineItems.size() > 0)) {
        currentStage = req.querystring.stage ? req.querystring.stage : 'payment';
    } else if (viewData.customer.registeredUser === true && currentBasket.getProductLineItems().size() > 0) {
        // Only ProductLineItem with registered User
        currentStage = req.querystring.stage ? req.querystring.stage : 'shipping';
    } else {
        currentStage = req.querystring.stage ? req.querystring.stage : 'customer';
    }
    viewData.currentStage = currentStage;
    // GC Changes ENDS

    // called generic function to sort the country list alphabetically
    var countriesGroup = currentSite.getCustomPreferenceValue('countriesGroup');
    viewData.isCountriesGroupConfigured = false;
    if (countriesGroup && countriesGroup.length) {
        var addressFormCountryList = viewData.forms.shippingForm.shippingAddress.addressFields.country.options;
        var addressFormSortedCountrylist = COHelpers.formFieldCountrySort(addressFormCountryList, countriesGroup);
        viewData.forms.shippingForm.shippingAddress.addressFields.country.options = addressFormSortedCountrylist.sortedCountryList;
        viewData.forms.billingForm.addressFields.country.options = addressFormSortedCountrylist.sortedCountryList;
        viewData.isCountriesGroupConfigured = addressFormSortedCountrylist.isValidCountriesGroup;
        viewData.countriesGroupListCount = addressFormSortedCountrylist.countriesGroupListCount;
    }

    res.setViewData(viewData);

    this.on('route:BeforeComplete', function (req, res) {
        try {
            var viewData = res.getViewData();
            var countryPhoneCode = '';
            if (viewData.order && viewData.order.shipping.length > 0 && viewData.order.shipping[0].shippingAddress) {
                if (!empty(viewData.order.shipping[0].shippingAddress.countryPhoneNumCode) && viewData.order.shipping[0].shippingAddress.countryPhoneNumCode.toString().includes('+')) {
                    countryPhoneCode = viewData.order.shipping[0].shippingAddress.countryPhoneNumCode;
                }
                viewData.order.shipping[0].shippingAddress.countryPhoneNumCode = countryPhoneCode;
            }
            if (viewData.order && viewData.order.billing && viewData.order.billing.billingAddress && viewData.order.billing.billingAddress.address) {
                if (!empty(viewData.order.billing.billingAddress.address.countryPhoneNumCode) && viewData.order.billing.billingAddress.address.countryPhoneNumCode.toString().includes('+')) {
                    countryPhoneCode = viewData.order.billing.billingAddress.address.countryPhoneNumCode;
                }
                viewData.order.billing.billingAddress.address.countryPhoneNumCode = countryPhoneCode;
            }
            var defaultLocale = Locale.getLocale(currentSite.defaultLocale);
            var countries = currentSite.getCustomPreferenceValue('countriesGroup');
            viewData.defaultCountryCode = defaultLocale.country;
            viewData.hideCountryCodeField = countries.includes(defaultLocale.country);
            res.setViewData(viewData);
        } catch (err) {
            res.setStatusCode(500);
            res.json({
                error: true,
                redirectUrl: URLUtils.url('Checkout-Begin').toString()
            });
        }
    });
    return next();
});

module.exports = server.exports();
