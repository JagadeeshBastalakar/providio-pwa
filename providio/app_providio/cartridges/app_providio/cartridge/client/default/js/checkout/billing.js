'use strict';

/**
 * TODO:
 *
 * This is the only place where overriding code is allowed.
 * Any custom logic or code related to checkout should be written in customCheckout.js.
 *
 */
/* eslint no-plusplus: ["error", { "allowForLoopAfterthoughts": true }] */

var base = require('base/checkout/billing');
var cleave = require('base/components/cleave');
var adyenBilling = null;
if (window.resources.preferences.paymentProvider === 'adyen') {
    adyenBilling = require('link_adyen/checkout/billing');
}

/**
 * Updates the billing address form values within payment forms without any payment instrument validation
 * @param {Object} order - the order model
 */
base.methods.updateBillingAddress = function (order) {
    var billing = order.billing;
    if (!billing.billingAddress || !billing.billingAddress.address) return;

    var form = $('form[name=dwfrm_billing]');
    if (!form) return;

    $('input[name$=_firstName]', form).val(billing.billingAddress.address.firstName);
    $('input[name$=_lastName]', form).val(billing.billingAddress.address.lastName);
    $('input[name$=_address1]', form).val(billing.billingAddress.address.address1);
    $('input[name$=_address2]', form).val(billing.billingAddress.address.address2);
    $('input[name$=_city]', form).val(billing.billingAddress.address.city);
    $('input[name$=_postalCode]', form).val(billing.billingAddress.address.postalCode);
    $('select[name$=_stateCode],input[name$=_stateCode]', form)
        .val(billing.billingAddress.address.stateCode);
    $('select[name$=_country]', form).val(billing.billingAddress.address.countryCode.value);
    $('input[name$=_phone]', form).val(billing.billingAddress.address.phone);
    $('input[name$=_countryPhoneNumCode]', form).val(billing.billingAddress.address.countryPhoneNumCode);
    $('input[name$=_email]', form).val(order.orderEmail);
}

/**
 * Returns Updated Payment Provider Summary
 * function
 * @param {Object} $paymentSummary Selector contained in the Payment Summary
 */
function updatePaymentProviderSummery($paymentSummary) {
    base.methods.updatePaymentInformation = function (order) {
        // update payment details
        var htmlToAppend = '';
        var payment = order.billing.payment;
        var selectedPaymentInstruments = payment.selectedPaymentInstruments;
        if (payment) {
            if (selectedPaymentInstruments) {
                for (var i = 0; i < selectedPaymentInstruments.length; i++) {
                    var paymentInstrument = selectedPaymentInstruments[i];
                    if (paymentInstrument.paymentMethod === 'FREE_ORDER') {
                        htmlToAppend += '<span><div>FREE ORDER</div></span>';
                    } else if (paymentInstrument.paymentMethod === 'COD') {
                        htmlToAppend += '<span><div>Cash on Delivery</div></span>';
                    }
                }
            }
            if (window.resources.preferences.paymentProvider === 'stripe') {
                if (payment && selectedPaymentInstruments && selectedPaymentInstruments.length > 0) {
                    for (var j = 0; j < selectedPaymentInstruments.length; j++) {
                        var selectedPaymentInstrument = selectedPaymentInstruments[j];
                        if (selectedPaymentInstrument.paymentMethod === 'CREDIT_CARD') {
                            htmlToAppend += '<span>' + order.resources.cardType + ' '
                                + selectedPaymentInstrument.type
                                + '</span><div>'
                                + selectedPaymentInstrument.maskedCreditCardNumber
                                + '</div><div><span>'
                                + order.resources.cardEnding + ' '
                                + selectedPaymentInstrument.expirationMonth
                                + '/' + selectedPaymentInstrument.expirationYear
                                + '</span></div>';
                        } else if (selectedPaymentInstrument.paymentMethod === 'GIFT_CERTIFICATE') {
                            // Render a gift card payment instrument
                            htmlToAppend += '<span class="gift-certificate"><span> ' + 'GIFT CERTIFICATE'
                                + '</span><div>'
                                + selectedPaymentInstrument.maskedGiftCertificateCode
                                + '</div><div><span>'
                                + '</span></div></span>';
                        }
                    }
                } else if ($('.payment-information').data('payment-method-id') === 'Sezzle') {
                    htmlToAppend += '<span><div>Sezzle</div></span>';
                } else if ($('.payment-information').data('payment-method-id') === 'PayPal') {
                    htmlToAppend += '<span><div>PayPal</div></span>';
                }
            } else if (window.resources.preferences.paymentProvider === 'braintree') {
                if (payment && selectedPaymentInstruments && selectedPaymentInstruments.length > 0) {
                    for (var z = 0; z < selectedPaymentInstruments.length; z++) {
                        var selectedPaymentMethod = selectedPaymentInstruments[z];
                        if (selectedPaymentMethod.paymentMethod === 'CREDIT_CARD') {
                            htmlToAppend += '<span class="bt-payment-detail"><span class="bt-credit-title">'
                                + 'Credit Card'
                                + '</span><div class="bt-credit-masknumber">'
                                + selectedPaymentMethod.maskedCreditCardNumber
                                + '</div><div class="bt-card-type">'
                                + selectedPaymentMethod.type
                                + '</div><div class="bt-card-price"><span>'
                                + order.totals.grandTotal
                                + '</span></div></span>';
                        } else if (selectedPaymentMethod.paymentMethod === 'PayPal') {
                            htmlToAppend += '<div class="braintree-payment-details bt-nospace"><div class="bt-paypal-title">' + selectedPaymentMethod.paymentMethod + '</div><div class="bt-credit-paypal">'
                                + selectedPaymentMethod.braintreePaypalEmail + '</div><div class="bt-card-price">'
                                + order.totals.grandTotal + '</div></div>';
                        } else if (selectedPaymentMethod.paymentMethod === 'GIFT_CERTIFICATE') {
                            // Render a gift card payment instrument
                            htmlToAppend += '<span class="gift-certificate"><span> ' + 'GIFT CERTIFICATE'
                                + '</span><div>'
                                + selectedPaymentMethod.maskedGiftCertificateCode
                                + '</div><div><span>'
                                + '</span></div></span>';
                        }
                    }
                }
            } else if (window.resources.preferences.paymentProvider === 'adyen' && adyenBilling) {
                var order$billing$paymen = payment.selectedPaymentInstruments;
                $paymentSummary.empty();
                if (order$billing$paymen !== null && order$billing$paymen !== void 0 && order$billing$paymen.length) {
                    for (var j = 0; j < selectedPaymentInstruments.length; j++) {
                        var selectedPayInstrument = selectedPaymentInstruments[j];
                        var paymentMethod = selectedPayInstrument.paymentMethod;

                        if (paymentMethod === 'AdyenPOS' || paymentMethod === 'AdyenComponent' || paymentMethod === 'CREDIT_CARD') {
                            adyenBilling.methods.appendPaymentMethod(selectedPayInstrument);
                            adyenBilling.methods.appendIssuerName(selectedPayInstrument);
                            adyenBilling.methods.appendMaskedCC(selectedPayInstrument);
                            adyenBilling.methods.appendExpiration(selectedPayInstrument, order);
                        } else if (paymentMethod === 'GIFT_CERTIFICATE') {
                            // Render a gift card payment instrument
                            htmlToAppend += '<span class="gift-certificate"><span> ' + 'GIFT CERTIFICATE'
                                + '</span><div>'
                                + selectedPayInstrument.maskedGiftCertificateCode
                                + '</div><div><span>'
                                + '</span></div></span>';
                        }
                    }
                    adyenBilling.methods.appendToPaymentSummary(htmlToAppend);
                }

                return; // we have already appended the content so we can return from here.
            }
        }
        $paymentSummary.empty().append(htmlToAppend);
    };
}

//* *************************** Start Affirm **************************************************
if (window.resources.preferences.bnplProvider === 'affirm') {
    base.methods.updatePaymentInformation = function (order) {
        // update payment details
        var $paymentSummary = $('.payment-details');
        var htmlToAppend = '';
        var payment = order.billing.payment;
        var selectedPaymentInstruments = payment.selectedPaymentInstruments;

        if (payment && selectedPaymentInstruments
            && selectedPaymentInstruments.length > 0 && ($('.payment-information').attr('data-payment-method-id') === 'CREDIT_CARD')) {
            htmlToAppend += '<span>' + order.resources.cardType + ' '
                + selectedPaymentInstruments[0].type
                + '</span><div>'
                + selectedPaymentInstruments[0].maskedCreditCardNumber
                + '</div><div><span>'
                + order.resources.cardEnding + ' '
                + selectedPaymentInstruments[0].expirationMonth
                + '/' + selectedPaymentInstruments[0].expirationYear
                + '</span></div>';
        } else {
            htmlToAppend += '<span><div class="js-affirm-payment-description">Affirm</div></span>';
        }

        $paymentSummary.empty().append(htmlToAppend);
    };
}
//* *************************** End Affirm *************************************************

//* *************************** Start braintree ***********************************************
if (window.resources.preferences.paymentProvider === 'braintree') {
    var $paymentSummary = $(document).find('.braintree-payment-details');
    if (!$paymentSummary.length > 0) {
        var $summaryDetails = document.querySelector('.summary-details .payment-details');
        if ($summaryDetails) {
            $summaryDetails.classList.add('braintree-payment-details');
        }
        $paymentSummary = $(document).find('.braintree-payment-details');
    }
    updatePaymentProviderSummery($paymentSummary);
}
//* *************************** End braintree *************************************************

//* *************************** Start Stripe ***********************************************
if (window.resources.preferences.paymentProvider === 'stripe') {
    var $paymentSummary = $('.payment-details, .payment-details-stripe');
    updatePaymentProviderSummery($paymentSummary);
}
//* *************************** End Stripe *************************************************

//* *************************** Start Stripe ***********************************************
if (window.resources.preferences.paymentProvider === 'razorpay') {
    var $paymentSummary = $('.payment-details, .payment-details-stripe');
    updatePaymentProviderSummery($paymentSummary);
}
//* *************************** End Stripe *************************************************

//* *************************** Start Adyen ***********************************************
if (window.resources.preferences.paymentProvider === 'adyen') {
    var $paymentSummary = $('.payment-details');
    updatePaymentProviderSummery($paymentSummary);
}
//* *************************** End Adyen *************************************************

// **************************** Start GC ***********************************************
if (window.resources.preferences.isGiftCertEnabled) {
    // If order is completely paid by GC, then skips credit card validations.
    base.methods.validateAndUpdateBillingPaymentInstrument = function (order) {
        var billing = order.billing;
        if (!billing.payment || !billing.payment.selectedPaymentInstruments || billing.payment.selectedPaymentInstruments.length <= 0) return;

        var form = $('form[name=dwfrm_billing]');
        if (!form) return;
        var instrument = billing.payment.selectedPaymentInstruments[0];
        $('select[name$=expirationMonth]', form).val(instrument.expirationMonth);
        $('select[name$=expirationYear]', form).val(instrument.expirationYear);
        // console issue in ios devices blocking the checkout So skipping cleave validation for ios devices
        var userAgent = navigator.userAgent.toLowerCase().match(/iphone|ipad|mac/);
        // Force security code and card number clear
        $('input[name$=securityCode]', form).val('');
        if (!order.orderIsPaid && !userAgent && $('input[name$=cardNumber]').length > 0) {
            $('input[name$=cardNumber]').data('cleave').setRawValue('');
        }
    };
}
// **************************** End GC *************************************************

/** This method helps to updated the data-payment-method-id attribute */
base.paymentTabs = function () {
    $('.payment-options .nav-item').on('click', function (e) {
        e.preventDefault();
        var methodID = $(this).data('method-id');
        $('.payment-information').attr('data-payment-method-id', methodID);
        if (methodID === 'PayPal') {
            var $selctAddressOption1 = $('#billingAddressSelector option[class="stored-paypal-address"]');
            $selctAddressOption1.prop('selected', true);
        } else if (!$('.billing-address').is(':visible')) {
            var $selctAddressOption2 = $('#billingAddressSelector option[selected="selected"]');
            $selctAddressOption2.prop('selected', true);
        }
    });
};

// ************************************* Start Commerce Payment********************************
/*
* making function as empty
 */
if (window.resources.preferences.paymentProvider === 'salesforce') {
    base.handleCreditCardNumber = function () { };
}

base.handleCreditCardNumber = function () {
    if ($('.cardNumber').length > 0) {
        cleave.handleCreditCardNumber('.cardNumber', '#cardType');
    }
};

base.selectSavedPaymentInstrument = function () {
    $(document).on('click', '.saved-payment-instrument', function (e) {
        e.preventDefault();
        $('.saved-payment-instrument').removeClass('selected-payment');
        $(this).addClass('selected-payment');
        $('.saved-payment-instrument .card-image').removeClass('checkout-hidden');
        $('.saved-payment-instrument .security-code-input').addClass('checkout-hidden');
        $('.saved-payment-instrument.selected-payment' +
            ' .card-image').addClass('checkout-hidden');
        $('.saved-payment-instrument.selected-payment ' +
            '.security-code-input').removeClass('checkout-hidden');
    });
},

module.exports = base;
