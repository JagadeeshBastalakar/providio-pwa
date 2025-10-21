'use strict';

var PayPalCheckoutModel = require('../models/payPalCheckoutModel');
var ErrorHandlingCheckoutModel = require('../errorhandler/errorHandlingCheckoutModel');
var payPalAccountList = require('./payPalList');

var braintreeClientInstancePromise;
var payPalConfigs;

/**
 * Initialize Checkout PayPal button functionality
 * @param {Promise} btClientInstancePromise BT Client Instance promise
 * @param {Object} payPalConfigurations PayPal checkout configurations object
 */
function initCheckout(btClientInstancePromise, payPalConfigurations) {
    var payPalButtonSelector = '.js_braintree_paypal_billing_button';
    var $continueButton = document.querySelector('button.submit-payment');

    var isVaultMode = payPalConfigurations.options.flow !== 'checkout';
    var requestBillingAgreement = Boolean(payPalConfigurations.options.requestBillingAgreement);
    var isFraudToolsEnabled = payPalConfigurations.isFraudToolsEnabled;
    var $loaderContainer = document.querySelector('.braintreePayPalLoader');

    var ErrorHandling = new ErrorHandlingCheckoutModel(payPalConfigurations.messages);
    var PayPalCheckoutPayment = new PayPalCheckoutModel(
        ErrorHandling,
        btClientInstancePromise,
        payPalButtonSelector,
        payPalConfigurations,
        isVaultMode,
        requestBillingAgreement,
        isFraudToolsEnabled,
        $continueButton,
        $loaderContainer
    );

    // Init account list
    payPalAccountList.init();
    // Generate Fraud Data if enabled
    PayPalCheckoutPayment.generateFraudData();
    // Init PayPal button
    PayPalCheckoutPayment.initPayment();

    /* ------- Hot fix that will be properly resolved in the future release -------------------------- */
    if (window.location.hash === '#placeOrder') {
        // check shipping
        const $shippingCountry = document.getElementById('shippingCountrydefault');
        const $shippingState = document.getElementById('shippingStatedefault');
        // on page load retrieving the value from attribute, since the state value is not loaded yet due to delay in multicountries
        var shippingStateVal = $shippingState.value || $shippingState && $shippingState.getAttribute('selected-state');

        if (!$shippingCountry.value || !shippingStateVal) {
            const $editShippingButton = document.querySelector('.shipping-summary button.edit-button');
            const $submitShippingButton = document.querySelector('.submit-shipping');

            $editShippingButton.click();
            $submitShippingButton.click();
        }
    }
    /* ----------------------------------------------------------------------------------------------- */
}

/**
 * Initialize Checkout PayPal button functionality.
 * Additional code was added which is used for total amount extracting which is needed for "Change Payment Method button" feature
 * @param {Promise} btClientInstancePromise BT Client Instance promise
 */
function init(btClientInstancePromise) {
    var $payPalButton = document.querySelector('.js_braintree_paypal_billing_button');
    var $paypalTab = $('.payment-options .nav-item[data-method-id="PayPal"]');
    var sessionPaymentMethodId;

    payPalConfigs = JSON.parse($payPalButton.getAttribute('data-braintree-config'));
    braintreeClientInstancePromise = btClientInstancePromise;
    sessionPaymentMethodId = payPalConfigs.sessionPaymentMethodId;

    // To load PayPal button only when buyer click (or from code) on PayPal Checkout tab
    $paypalTab.click(function () {
        var selectedMethodID = $(this).data('method-id');

        if (selectedMethodID === 'PayPal' && !window.payPalCheckoutWasInited) {
            window.payPalCheckoutWasInited = true;

            initCheckout(braintreeClientInstancePromise, payPalConfigs);
        }
    });

    // Case when buyer use 'ChangePM' button
    // After click we select PayPal PM and init the rest of PP logic
    if (sessionPaymentMethodId === 'PayPal') {
        $paypalTab.trigger('click');
    }
}

module.exports = {
    init
};
