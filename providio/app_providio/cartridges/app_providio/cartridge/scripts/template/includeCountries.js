'use strict';

/**
 * Should be executed after page footer
 * Renders a Countries and states object in DOM. This object will be used in JavaScript
 */
exports.afterFooter = function (pdict) {
    var action = pdict.action;
    if (action == 'Checkout-Begin' || action == 'Address-AddAddress' || action == 'Address-EditAddress' || action == 'CheckoutShippingServices-SubmitShipping' || action == 'Page-Show' || action === 'PaymentInstruments-AddPayment') {
        var ISML = require('dw/template/ISML');
        ISML.renderTemplate('includeCountries');
    }
};
