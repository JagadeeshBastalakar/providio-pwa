'use strict';

var processInclude = require('base/util');

$(document).ready(function () {
    processInclude(require('./product/detail'));
    // for commerce payment express checkout
    if (window.resources.preferences.paymentProvider === 'adyen') {
        processInclude(require('link_adyen/product/expressPayments'));
    }
    if (window.resources.preferences.subscriptionProvider == 'ordergroove' && window.OG) {
        processInclude(require('orderGroove/product/detail'));
    }
    // for commerce payment express checkout
    if (window.resources.preferences.paymentProvider == 'salesforce') {
        processInclude(require('commercepayments/product/payments'));
    }
});
