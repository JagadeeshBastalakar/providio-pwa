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
    createBraintreePayPalButtonConfig
} = require('~/cartridge/scripts/braintree/helpers/buttonConfigHelper');
var btBusinessLogic = require('~/cartridge/scripts/braintree/braintreeAPI/braintreeBusinessLogic');
var prefs = require('~/cartridge/config/braintreePreferences');
var csrfProtection = require('*/cartridge/scripts/middleware/csrf');
var braintreeConstants = require('~/cartridge/scripts/util/braintreeConstants');

server.extend(page);
server.append('Show', csrfProtection.generateToken, function (req, res, next) {
    var viewData = res.getViewData();
    var product = viewData.product;

    if (!product) {
        var productHelper = require('*/cartridge/scripts/helpers/productHelpers');
        var showProductPageHelperResult = productHelper.showProductPage(req.querystring, req.pageMetaData);

        if (showProductPageHelperResult && showProductPageHelperResult.product) {
            var pageLookupResult = productHelper.getPageDesignerProductPage(showProductPageHelperResult.product);
            if (pageLookupResult.page) {
                if (showProductPageHelperResult.product.online) {
                    product = showProductPageHelperResult.product;
                }
            }
        }
    }

    var isSetProductType = !empty(product.individualProducts);

    if (!isPaypalButtonEnabled('pdp') || isSetProductType) {
        next();
        return;
    }

    var BasketMgr = require('dw/order/BasketMgr');
    var basket = BasketMgr.getCurrentOrNewBasket();

    var clientToken = btBusinessLogic.getClientToken(basket.getCurrencyCode());
    var payPalButtonConfig = null;
    var defaultPaypalAddress = null;
    var isBasketEmpty = basket.getProductLineItems().isEmpty();
    var isCustomerEmailEmpty = empty(basket.getCustomerEmail());
    var dafaultPaypalShippingAddress = null;

    if (prefs.paymentMethods.BRAINTREE_PAYPAL.isActive) {
        payPalButtonConfig = createBraintreePayPalButtonConfig(basket, clientToken, braintreeConstants.PAGE_FLOW_PDP);

        if (product.price.sales) {
            payPalButtonConfig.options.amount = parseFloat(product.price.sales.decimalPrice);
        }

        var customerPaypalInstruments = getDefaultCustomerPaypalPaymentInstrument();

        if (customerPaypalInstruments) {
            defaultPaypalAddress = customer.getAddressBook().getPreferredAddress();

            // Creates the shipping address for 'ChangePM' button behavior
            if (!empty(defaultPaypalAddress) && payPalButtonConfig.changePMButtonEnabled) {
                dafaultPaypalShippingAddress = getDefaultCustomerShippingAddress(defaultPaypalAddress);
            }
        }
    }

    var braintree = {
        prefs: prefs,
        payPalButtonConfig: payPalButtonConfig,
        cartQuantity: basket.productQuantityTotal,
        sfraCheckoutFormFields: getSFRACheckoutFormFields(),
        sfraCustomerFormFields: getSFRACustomerFormFields(),
        submitCustomerUrl: prefs.submitCustomerUrl,
        clientToken: clientToken,
        isBasketEmpty: isBasketEmpty,
        isCustomerEmailEmpty: isCustomerEmailEmpty,
        // An Address for change PM button behavior
        dafaultPaypalShippingAddress: dafaultPaypalShippingAddress
    };

    res.setViewData({
        braintree: braintree
    });

    next();
});

module.exports = server.exports();
