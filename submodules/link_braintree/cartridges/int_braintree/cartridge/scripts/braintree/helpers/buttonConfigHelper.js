'use strict';

var Site = require('dw/system/Site');
var URLUtils = require('dw/web/URLUtils');
var Resource = require('dw/web/Resource');

var prefs = require('~/cartridge/config/braintreePreferences');
var {
    addDefaultShipping,
    getAmountPaid,
    createSRCImageUrl,
    getSessionPaymentMethodId
} = require('~/cartridge/scripts/braintree/helpers/paymentHelper');
var braintreeConstants = require('~/cartridge/scripts/util/braintreeConstants');

var {
    getCustomerPaymentInstruments
} = require('~/cartridge/scripts/braintree/helpers/customerHelper');

var btBusinessLogic = require('~/cartridge/scripts/braintree/braintreeAPI/braintreeBusinessLogic');

var buttonConfigHelper = {};

/**
 * Returns the type of the instance(TEST/PRODUCTION)
 * @returns {string} The type of the instance
 */
function getInstanceType() {
    var System = require('dw/system/System');
    var instanceTypeNumber = System.instanceType;
    var instanceType = '';

    switch (instanceTypeNumber) {
        case System.PRODUCTION_SYSTEM:
            instanceType = braintreeConstants.PRODUCTION_SYSTEM_TYPE;
            break;
        default:
            instanceType = braintreeConstants.DEVELOPMENT_SYSTEM_TYPE;
            break;
    }

    return instanceType;
}

/**
 * Returns Whether 'Channge payment method button' is enabled
 * @returns {boolean} Whether 'Channge payment method button' is enabled
 */
function isChangePMButtonEnabled() {
    var customerPaypalPaymentInstruments;
    var customerPaypalPmFromBraintree;

    // 'Change Payment Method Button' works only for registered users
    if (customer.registered) {
        customerPaypalPaymentInstruments = getCustomerPaymentInstruments(prefs.paymentMethods.BRAINTREE_PAYPAL.paymentMethodId);
        customerPaypalPmFromBraintree = btBusinessLogic.getPaypalCustomerPmDataFromBraintree();

        return prefs.changePMButtonEnabled &&
            customerPaypalPmFromBraintree !== null &&
            customerPaypalPaymentInstruments.length !== 0;
    }

    return false;
}

/**
 * Returns configuration style object for paypal button
 * @param {string} pageFlow Name of flow that called the method
 * @returns {Object} Style configuration object
 */
function getPaypalButtonStyleConfigs(pageFlow) {
    var styleConfigs;

    switch (pageFlow) {
        case braintreeConstants.PAGE_FLOW_PDP:
            styleConfigs = prefs.paypalPdpButtonConfig;
            break;
        case braintreeConstants.PAGE_FLOW_CART:
            styleConfigs = prefs.paypalCartButtonConfig;
            break;
        case braintreeConstants.PAGE_FLOW_MINICART:
            styleConfigs = prefs.paypalMiniCartButtonConfig;
            break;
        default:
            styleConfigs = prefs.paypalBillingButtonConfig;
            break;
    }

    return styleConfigs;
}

/**
 * Creates general button config object for all payment methods
 * @param {dw.order.BasketMgr} basket Basket Object
 * @param {string} clientToken Braintree clientToken
 * @returns {Object} Button config object
 */
buttonConfigHelper.createGeneralButtonConfig = function (basket, clientToken) {
    var amount = getAmountPaid(basket);
    var sessionCurrency = request.session.currency.currencyCode;

    var currency = amount.valueOrNull === null ? sessionCurrency : amount.getCurrencyCode();
    var buttonConfig = {
        clientToken: clientToken,
        messages: {
            CLIENT_REQUEST_TIMEOUT: Resource.msg('braintree.error.CLIENT_REQUEST_TIMEOUT', 'locale', null),
            CLIENT_GATEWAY_NETWORK: Resource.msg('braintree.error.CLIENT_GATEWAY_NETWORK', 'locale', null),
            CLIENT_REQUEST_ERROR: Resource.msg('braintree.error.CLIENT_REQUEST_ERROR', 'locale', null),
            CLIENT_MISSING_GATEWAY_CONFIGURATION: Resource.msg('braintree.error.CLIENT_MISSING_GATEWAY_CONFIGURATION', 'locale', null)
        },
        options: {
            amount: parseFloat(amount.getValue()),
            currency: currency
        },
        sessionPaymentMethodId: getSessionPaymentMethodId(basket),
        isBuyerAuthenticated: customer.isAuthenticated(),
        getOrderInfoUrl: URLUtils.url('Braintree-GetOrderInfo').toString()
    };

    return buttonConfig;
};

/**
* Creates config button object for paypal
* @param {Basket} basket Basket Object
* @param {string} clientToken Braintree clientToken
* @param {string} currentFlow Name of flow that called the method
* @returns {Object} button config object
*/
buttonConfigHelper.createBraintreePayPalButtonConfig = function (basket, clientToken, currentFlow) {
    var locale = Site.getCurrent().getDefaultLocale();
    var displayName = empty(prefs.paypalDisplayName) ? '' : prefs.paypalDisplayName;
    var enableFundingList = prefs.enableFundingList;
    var disableFundingList = prefs.disableFundingList;
    var changePMButtonEnabled = isChangePMButtonEnabled();
    var vaultModeEnabled = prefs.vaultMode;
    var billingAgreementDescription = empty(prefs.paypalBillingAgreementDescription) ? '' : prefs.paypalBillingAgreementDescription;
    var paypalMessages = {
        PAYPAL_ACCOUNT_TOKENIZATION_FAILED: Resource.msg('braintree.error.PAYPAL_ACCOUNT_TOKENIZATION_FAILED', 'locale', null),
        PAYPAL_INVALID_PAYMENT_OPTION: Resource.msg('braintree.error.PAYPAL_INVALID_PAYMENT_OPTION', 'locale', null),
        PAYPAL_FLOW_FAILED: Resource.msg('braintree.error.PAYPAL_FLOW_FAILED', 'locale', null),
        PAYPAL_BROWSER_NOT_SUPPORTED: Resource.msg('braintree.error.PAYPAL_BROWSER_NOT_SUPPORTED', 'locale', null),
        PAYPAL_BILLING_ADDRESS_NOT_SUPPORTED: Resource.msg('braintree.error.PAYPAL_BILLING_ADDRESS_NOT_SUPPORTED', 'locale', null),
        CUSTOM_PAYPAL_ZERO_AMOUNT_ERROR: Resource.msg('braintree.error.CUSTOM_PAYPAL_ZERO_AMOUNT_ERROR', 'locale', null)
    };
    var paymentSpecificConfigs = {
        paymentMethodName: prefs.paymentMethods.BRAINTREE_PAYPAL.paymentMethodId,
        paypalConfig: getPaypalButtonStyleConfigs(currentFlow),
        isFraudToolsEnabled: prefs.isPaypalFraudToolsEnabled,
        paypalHandle: prefs.checkoutFromCartUrl,
        redirectUrl: URLUtils.url('Checkout-Begin', 'stage', 'placeOrder').toString(),
        changePMButtonEnabled: changePMButtonEnabled,
        vaultModeEnabled: vaultModeEnabled
    };
    var braintreePaypalButtonConfig = buttonConfigHelper.createGeneralButtonConfig(basket, clientToken);
    var flow = braintreeConstants.PAGE_FLOW_CHECKOUT;
    var intent = prefs.paypalIntent;

    if (vaultModeEnabled) {
        flow = braintreeConstants.FLOW_VAULT;
    }

    if (prefs.paypalOrderIntent) {
        intent = braintreeConstants.INTENT_TYPE_ORDER;
        flow = braintreeConstants.PAGE_FLOW_CHECKOUT;
    }

    var paypalOptions = {
        flow: flow,
        intent: intent,
        locale: locale,
        enableShippingAddress: true,
        billingAgreementDescription: billingAgreementDescription,
        displayName: displayName
    };

    if (!empty(enableFundingList)) {
        paypalOptions.enableFundingList = enableFundingList.join(',');
    }

    if (!empty(disableFundingList)) {
        paypalOptions.disableFundingList = disableFundingList.join(',');
    }

    for (var config in paymentSpecificConfigs) {
        braintreePaypalButtonConfig[config] = paymentSpecificConfigs[config];
    }

    // Sets PayPal related messages
    for (var paypalMessage in paypalMessages) {
        braintreePaypalButtonConfig.messages[paypalMessage] = paypalMessages[paypalMessage];
    }

    // Sets PayPal related options
    for (var paypalOption in paypalOptions) {
        braintreePaypalButtonConfig.options[paypalOption] = paypalOptions[paypalOption];
    }

    if (prefs.isSettle && !prefs.paypalOrderIntent) {
        braintreePaypalButtonConfig.options.useraction = braintreeConstants.BUTTON_CONFIG_OPTIONS_USERACTION_COMMIT;
    }

    // Case for 'Change Payment Method Button' with enabled 'Vault'
    // Checkout with vault flow
    if (changePMButtonEnabled && vaultModeEnabled) {
        braintreePaypalButtonConfig.options.requestBillingAgreement = true;
        braintreePaypalButtonConfig.options.flow = braintreeConstants.FLOW_CHECKOUT;
    }

    if (currentFlow !== braintreeConstants.PAGE_FLOW_CHECKOUT) {
        braintreePaypalButtonConfig.options.style = {
            layout: braintreeConstants.BUTTON_CONFIG_OPTIONS_STYLE_LAYOUT_HORIZONTAL,
            label: braintreeConstants.BUTTON_CONFIG_PAYPAL,
            maxbuttons: 1,
            fundingicons: false,
            shape: braintreeConstants.BUTTON_CONFIG_OPTIONS_STYLE_SHAPE_RECT,
            size: braintreeConstants.BUTTON_CONFIG_OPTIONS_STYLE_SIZE_MEDIUM,
            tagline: false
        };

        addDefaultShipping(basket);
    }

    return braintreePaypalButtonConfig;
};

/**
* Creates config button object for Apple Pay
* @param {Basket} basket Basket object
* @param {string} clientToken Braintree clientToken
* @param {string} currentFlow Name of flow that called the method
* @returns {Object} button config object
*/
buttonConfigHelper.createBraintreeApplePayButtonConfig = function (basket, clientToken, currentFlow) {
    var applePayButtonConfig = buttonConfigHelper.createGeneralButtonConfig(basket, clientToken);
    var isCartFlow = currentFlow === braintreeConstants.PAGE_FLOW_CART;
    var paymentSpecificConfigs = {
        paymentMethodName: prefs.paymentMethods.BRAINTREE_APPLEPAY.paymentMethodId,
        isFraudToolsEnabled: prefs.isPaypalFraudToolsEnabled,
        isRequiredBillingContactFields: true,
        isRequiredShippingContactFields: isCartFlow
    };

    if (isCartFlow) {
        addDefaultShipping(basket);
    }

    for (var config in paymentSpecificConfigs) {
        applePayButtonConfig[config] = paymentSpecificConfigs[config];
    }

    applePayButtonConfig.options.displayName = prefs.applepayDisplayName;

    return applePayButtonConfig;
};

/**
* Creates config button object for Venmo
* @param {Basket} basket Basket object
* @param {string} clientToken Braintree clientToken
* @returns {Object} button config object
*/
buttonConfigHelper.createBraintreeVenmoButtonConfig = function (basket, clientToken) {
    var venmoButtonConfig = buttonConfigHelper.createGeneralButtonConfig(basket, clientToken);
    venmoButtonConfig.paymentMethodName = prefs.paymentMethods.BRAINTREE_VENMO.paymentMethodId;
    venmoButtonConfig.options.displayName = prefs.venmoDisplayName;

    var venmoMessages = {
        VENMO_ZERO_AMOUNT_ERROR: Resource.msg('braintree.error.VENMO_ZERO_AMOUNT_ERROR', 'locale', null)
    };

    for (var message in venmoMessages) {
        venmoButtonConfig.messages[message] = venmoMessages[message];
    }

    return venmoButtonConfig;
};

/**
* Creates config button object for LPM
* @param {Basket} basket Basket object
* @param {string} clientToken Braintree clientToken
* @returns {Object} button config object
*/
buttonConfigHelper.createBraintreeLocalPaymentMethodButtonConfig = function (basket, clientToken) {
    var localPaymentMethodButtonConfig = buttonConfigHelper.createGeneralButtonConfig(basket, clientToken);
    var paymentSpecificConfigs = {
        paymentMethodName: prefs.paymentMethods.BRAINTREE_LOCAL.paymentMethodIds,
        paymentConfirmUrl: URLUtils.url('Braintree-PaymentConfirm').toString(),
        fallbackUrl: URLUtils.https('Braintree-FallbackProcess').toString()
    };

    for (var config in paymentSpecificConfigs) {
        localPaymentMethodButtonConfig[config] = paymentSpecificConfigs[config];
    }

    localPaymentMethodButtonConfig.options.displayName = '';

    return localPaymentMethodButtonConfig;
};

/**
* Creates config button object for Google Pay
* @param {Basket} basket Basket object
* @param {string} clientToken Braintree clientToken
* @param {string} currentFlow Name of flow that called the method
* @returns {Object} button config object
*/
buttonConfigHelper.createBraintreeGooglePayButtonConfig = function (basket, clientToken, currentFlow) {
    var googlepayButtonConfig = buttonConfigHelper.createGeneralButtonConfig(basket, clientToken);
    var paymentSpecificConfigs = {
        paymentMethodName: prefs.paymentMethods.BRAINTREE_GOOGLEPAY.paymentMethodId,
        isFraudToolsEnabled: prefs.isFraudToolsEnabled,
        googleMerchantId: prefs.googleMerchantId,
        instanceType: getInstanceType()
    };
    var googlePayOptions = {
        displayName: prefs.googlepayDisplayName,
        isShippingAddressRequired: currentFlow === braintreeConstants.PAGE_FLOW_CART
    };

    for (var config in paymentSpecificConfigs) {
        googlepayButtonConfig[config] = paymentSpecificConfigs[config];
    }

    for (var option in googlePayOptions) {
        googlepayButtonConfig.options[option] = googlePayOptions[option];
    }

    return googlepayButtonConfig;
};

/**
* Creates config button object for SRC
* @param {Basket} basket Basket object
* @param {string} clientToken Braintree clientToken
* @param {string} currentFlow Name of flow that called the method
* @returns {Object} button config object
*/
buttonConfigHelper.createBraintreeSrcButtonConfig = function (basket, clientToken, currentFlow) {
    var srcButtonConfig = buttonConfigHelper.createGeneralButtonConfig(basket, clientToken);
    var buttonSettings = currentFlow !== braintreeConstants.PAGE_FLOW_CHECKOUT ?
        prefs.SRCCartButtonConfig : prefs.SRCBillingButtonConfig;

    var srcMessages = {
        CUSTOM_SRC_ZERO_AMOUNT_ERROR: Resource.msg('braintree.error.CUSTOM_SRC_ZERO_AMOUNT_ERROR', 'locale', null)
    };

    for (var message in srcMessages) {
        srcButtonConfig.messages[message] = srcMessages[message];
    }

    var paymentSpecificConfigs = {
        paymentMethodName: prefs.paymentMethods.BRAINTREE_SRC.paymentMethodId,
        isFraudToolsEnabled: prefs.isFraudToolsEnabled,
        SRCImageUrl: createSRCImageUrl(prefs.SRCImageLink, buttonSettings),
        settings: buttonSettings
    };

    for (var config in paymentSpecificConfigs) {
        srcButtonConfig[config] = paymentSpecificConfigs[config];
    }

    srcButtonConfig.options.isShippingAddressRequired = currentFlow === braintreeConstants.PAGE_FLOW_CART;

    if (currentFlow === braintreeConstants.PAGE_FLOW_CART) {
        srcButtonConfig.options.displayName = prefs.srcDisplayName;
    } else {
        srcButtonConfig.isNeedHideContinueButton = true;
    }

    return srcButtonConfig;
};

module.exports = buttonConfigHelper;
