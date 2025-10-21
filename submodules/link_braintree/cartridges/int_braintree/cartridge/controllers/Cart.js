'use strict';

var page = module.superModule;
var server = require('server');

var {
    getDefaultCustomerPaypalPaymentInstrument,
    getDefaultCustomerShippingAddress
} = require('~/cartridge/scripts/braintree/helpers/customerHelper');
var {
    isPaypalButtonEnabled,
    getSFRACheckoutFormFields,
    getSFRACustomerFormFields
} = require('~/cartridge/scripts/braintree/helpers/paymentHelper');

var {
    createBraintreeSrcButtonConfig,
    createBraintreePayPalButtonConfig,
    createBraintreeGooglePayButtonConfig,
    createBraintreeApplePayButtonConfig
} = require('~/cartridge/scripts/braintree/helpers/buttonConfigHelper');

var btBusinessLogic = require('~/cartridge/scripts/braintree/braintreeAPI/braintreeBusinessLogic');
var csrfProtection = require('*/cartridge/scripts/middleware/csrf');
var prefs = require('~/cartridge/config/braintreePreferences');
var braintreeConstants = require('~/cartridge/scripts/util/braintreeConstants');

server.extend(page);
server.append('Show',
    csrfProtection.generateToken,
    function (req, res, next) {
        var BasketMgr = require('dw/order/BasketMgr');
        var basket = BasketMgr.getCurrentBasket();

        if (!basket) {
            next();
            return;
        }

        var clientToken = btBusinessLogic.getClientToken(basket.getCurrencyCode());
        var payPalButtonConfig = null;
        var applePayButtonConfig = null;
        var googlepayButtonConfig = null;
        var srcButtonConfig = null;
        var defaultPaypalAddress = null;
        var dafaultPaypalShippingAddress = null;

        if (prefs.paymentMethods.BRAINTREE_PAYPAL.isActive && isPaypalButtonEnabled(braintreeConstants.PAGE_FLOW_CART)) {
            payPalButtonConfig = createBraintreePayPalButtonConfig(basket, clientToken, braintreeConstants.PAGE_FLOW_CART);

            var customerPaypalInstruments = getDefaultCustomerPaypalPaymentInstrument();

            if (customerPaypalInstruments) {
                defaultPaypalAddress = customer.getAddressBook().getPreferredAddress();

                if (!empty(defaultPaypalAddress) && payPalButtonConfig.changePMButtonEnabled) {
                    dafaultPaypalShippingAddress = getDefaultCustomerShippingAddress(defaultPaypalAddress);
                }
            }
        }

        if (prefs.paymentMethods.BRAINTREE_APPLEPAY.isActive && prefs.applepayVisibilityOnCart) {
            applePayButtonConfig = createBraintreeApplePayButtonConfig(basket, clientToken, braintreeConstants.PAGE_FLOW_CART);
        }

        if (prefs.paymentMethods.BRAINTREE_GOOGLEPAY.isActive && prefs.googlepayVisibilityOnCart) {
            googlepayButtonConfig = createBraintreeGooglePayButtonConfig(basket, clientToken, braintreeConstants.PAGE_FLOW_CART);
        }

        if (prefs.paymentMethods.BRAINTREE_SRC.isActive && prefs.srcVisibilityOnCart) {
            srcButtonConfig = createBraintreeSrcButtonConfig(basket, clientToken, braintreeConstants.PAGE_FLOW_CART);
        }

        res.setViewData({
            braintree: {
                prefs: prefs,
                payPalButtonConfig: payPalButtonConfig,
                applePayButtonConfig: applePayButtonConfig,
                googlepayButtonConfig: googlepayButtonConfig,
                srcButtonConfig: srcButtonConfig,
                checkoutFromCartUrl: prefs.checkoutFromCartUrl,
                placeOrdeUrl: prefs.placeOrdeUrl,
                submitCustomerUrl: prefs.submitCustomerUrl,
                sfraCheckoutFormFields: getSFRACheckoutFormFields(),
                sfraCustomerFormFields: getSFRACustomerFormFields(),
                clientToken: clientToken,
                isCustomerEmailEmpty: empty(basket.getCustomerEmail()),
                dafaultPaypalShippingAddress: dafaultPaypalShippingAddress
            },
            addressForm: server.forms.getForm('address')
        });

        next();
    });

server.extend(page);
server.append('MiniCartShow', csrfProtection.generateToken, function (req, res, next) {
    if (!isPaypalButtonEnabled(braintreeConstants.PAGE_FLOW_MINICART)) {
        next();
        return;
    }

    var BasketMgr = require('dw/order/BasketMgr');
    var basket = BasketMgr.getCurrentBasket();
    var dafaultPaypalShippingAddress = null;

    if (!basket) {
        next();
        return;
    }

    var clientToken = btBusinessLogic.getClientToken(basket.getCurrencyCode());
    var payPalButtonConfig = null;
    var defaultPaypalAddress = null;

    if (prefs.paymentMethods.BRAINTREE_PAYPAL.isActive) {
        payPalButtonConfig = createBraintreePayPalButtonConfig(basket, clientToken, braintreeConstants.PAGE_FLOW_MINICART);

        var customerPaypalInstruments = getDefaultCustomerPaypalPaymentInstrument();

        if (customerPaypalInstruments && payPalButtonConfig) {
            defaultPaypalAddress = customer.getAddressBook().getPreferredAddress();

            // Creates the shipping address for 'ChangePM' button behavior
            if (!empty(defaultPaypalAddress) && payPalButtonConfig.changePMButtonEnabled) {
                dafaultPaypalShippingAddress = getDefaultCustomerShippingAddress(defaultPaypalAddress);
            }
        }
    } else {
        next();
        return;
    }

    res.setViewData({
        braintree: {
            payPalButtonConfig: payPalButtonConfig,
            sfraCheckoutFormFields: getSFRACheckoutFormFields(),
            sfraCustomerFormFields: getSFRACustomerFormFields(),
            placeOrdeUrl: prefs.placeOrdeUrl,
            clientToken: clientToken,
            isCustomerEmailEmpty: empty(basket.getCustomerEmail()),
            submitCustomerUrl: prefs.submitCustomerUrl,
            // An Address for change PM button behavior
            dafaultPaypalShippingAddress: dafaultPaypalShippingAddress
        },
        addressForm: server.forms.getForm('address')
    });

    next();
});

module.exports = server.exports();
