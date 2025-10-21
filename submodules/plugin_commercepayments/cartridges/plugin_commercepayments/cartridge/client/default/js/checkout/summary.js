'use strict';

var base = require('base/checkout/summary');
var baseUpdateTotals = base.updateTotals;

/**
 * updates the totals summary
 * @param {Array} totals - the totals data
 */
function updateTotals(totals) {
    baseUpdateTotals.call(this, totals);

    if (typeof totals.giftCertificatesApplied !== 'undefined' && totals.giftCertificatesApplied.value) {
        $('.gift-certificates-applied-total').text(totals.giftCertificatesApplied.formatted);

        if (totals.giftCertificatesApplied.value < 0) {
            $('.gift-certificates-applied').removeClass('hide-gift-certificates-applied');
        } else {
            $('.gift-certificates-applied').addClass('hide-gift-certificates-applied');
        }
    }
}

/**
 * This function is written to show the applied Gc Amount in order summary and to active/inactive Credit Card section in billing page
 */
function updateGcTotals (order) {
    $('.gift-certificate-total').text('-' + order.gcPaymentInstrument.formattedTotal);
    $('.redemption.giftcert').html(order.updateRenderedGcHtml);

    if (!order.orderIsPaid) {
        $('.js-payment-options').removeClass('d-none');
        $('.gift-cert-tab').removeClass('active');
        $('.gift-cert-used').addClass('d-none');
    } else {
        $('.js-payment-options').addClass('d-none');
        $('.gift-cert-tab').addClass('active');
        $('.gift-cert-used').removeClass('d-none');
    }
}

base.updateGcTotals = updateGcTotals;
base.updateTotals = updateTotals;

module.exports = base;
