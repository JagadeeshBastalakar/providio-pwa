'use strict';

var billingCheckoutPageHelper = require('./helpers/billingCheckoutPageHelper');

/* --------------------------Checkout page------------------------- */
var $checkoutPage = document.querySelector('.js-dropin-checkout-page-billing-step');
var isCheckoutPage = Boolean($checkoutPage);
var dropinCheckoutComponent = require('./components/dropinCheckoutComponent');

// DropIn-UI on checkout page initialization
if (isCheckoutPage) {
    // Hides the 'Next:Place order button'
    document.querySelector('.submit-payment').style.display = 'none';

    billingCheckoutPageHelper.fillPaymentSummaryContainer();
    dropinCheckoutComponent.init();
}

/* --------------------------Cart page------------------------- */
var $cartPage = document.querySelector('.braintree-dropin-cart-wrap');
var isCartPage = Boolean($cartPage);
var dropinCartComponent = require('./components/dropinCartComponent');

// DropIn-UI on cart page initialization
if (isCartPage) {
    dropinCartComponent.init();
}

/* --------------------------Account page------------------------- */
var $accountPage = document.querySelector('.js-dropin-account-step');
var isAccountPage = Boolean($accountPage);
var dropinAccountComponent = require('./components/dropinAccountComponent');

// DropIn-UI on account page initialization
if (isAccountPage) {
    dropinAccountComponent.init();
}
/* --------------------------Mini Cart------------------------- */
var dropinMiniCartComponent = require('./components/dropinMiniCartComponent');

// DropIn-UI on mini cart page initialization
dropinMiniCartComponent.init();

/* --------------------------Pdp page ------------------------- */
var dropinPdpComponent = require('./components/dropinPdpComponent');
var $pdpPage = document.querySelector('.prices-add-to-cart-actions .js-dropin-pdp-page-billing-step');
var isPdpPage = Boolean($pdpPage);

if (isPdpPage) {
    dropinPdpComponent.init();
}