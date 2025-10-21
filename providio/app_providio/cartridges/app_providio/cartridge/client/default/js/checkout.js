'use strict';

var processInclude = require('base/util');
$(document).ready(function () {
    if (window.resources.preferences.isGiftCertEnabled) {
        processInclude(require('./checkout/giftCertificate'));
    }

    if (window.resources.preferences.paymentProvider === 'salesforce' && ($('#checkout-main').hasClass('commercepayments'))) {
        processInclude(require('commercepayments/checkout/checkout'));
        processInclude(require('commercepayments/checkout/payments'));
    } else {
        processInclude(require('./checkout/checkout'));
    }

    if (window.resources.preferences.paymentProvider === 'cybersource' && window.resources.preferences.bnplProvider !== 'affirm') {
        processInclude(require('./cybersourceBilling'));
    }

    if (window.resources.preferences.paymentProvider === 'adyen') {
        var adyenCheckout = require('link_adyen/adyenCheckout');
        var name = 'paymentError';
        var error = new RegExp("[?&]".concat(encodeURIComponent(name), "=([^&]*)")).exec(window.location.search);
        var paymentStage = (new RegExp('[?&]stage=payment([^&]*)').exec(window.location.search) || new RegExp('[?&]stage=placeOrder([^&]*)').exec(window.location.search));
        if (error || paymentStage) {
            if (error) {
                $('.error-message').show();
                $('.error-message-text').text(decodeURIComponent(error[1]));
            }
            adyenCheckout.renderGenericComponent();
        }
        $('#selectedPaymentOption').val($('.payment-options .nav-item .active').parent().attr('data-method-id'));
        processInclude(require('link_adyen/checkout/billing'));
    }
    processInclude(require('./checkout/customCheckout'));
});
