'use strict';

var server = require('server');
server.extend(module.superModule);

var Site = require('dw/system/Site');
var IsCartridgeEnabled = Site.getCurrent().getCustomPreferenceValue('IsCartridgeEnabled');

if (IsCartridgeEnabled) {
    server.append('Show', function (req, res, next) {
        var URLUtils = require('dw/web/URLUtils');
        var viewData = res.getViewData();
        var paymentMethods = viewData.account.customerPaymentInstruments;

        viewData.viewSavedPaymentsUrl = URLUtils.url('PaymentInstruments-List').toString();
        var showSavedCards = false;
        if (paymentMethods.empty) {
            viewData.payment = null;
        } else {
            viewData.payment = paymentMethods[0];
            showSavedCards = true;
        }
        viewData.showSavedCards = showSavedCards;

        res.setViewData(viewData);
        next();
    });
}

module.exports = server.exports();
