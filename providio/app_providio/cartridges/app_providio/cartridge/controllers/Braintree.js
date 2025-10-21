'use strict';

var server = require('server');
server.extend(module.superModule);

server.prepend('AccountAddCreditCardHandle', function (req, res, next) {
    var httpParameterMap = request.httpParameterMap;
    var braintreeCardMaskNumber = httpParameterMap.braintreeCardMaskNumber.stringValue;
    var preferred = httpParameterMap.preferred.stringValue;
    var paymentForm = server.forms.getForm('creditCard');

    res.setViewData({
        name: paymentForm.cardOwner.value,
        cardType: paymentForm.cardType.value,
        cardNumber: braintreeCardMaskNumber,
        preferred: preferred
    });

    return next();
});

server.append('AccountAddCreditCardHandle', function (req, res, next) {
    var Site = require('dw/system/Site');
    var HookMgr = require('dw/system/HookMgr');
    var Transaction = require('dw/system/Transaction');

    var viewData = res.getViewData();
    var cardNumber = viewData.cardNumber;
    var cardName = viewData.name;
    var cardType = viewData.cardType;
    var preferred = viewData.preferred;

    var orderGrooveToken = Site.getCurrent().getCustomPreferenceValue('OrderGrooveToken');
    customer = 'raw' in req.currentCustomer ? req.currentCustomer.raw : req.currentCustomer;

    // return if newly added payment instrument is not opted for all subscriptions or if ordergroove token is not enabled
    if (!preferred || !orderGrooveToken || !HookMgr.hasHook('ordergroove.payment')) {
        return next();
    }

    var paymentInstruments = customer.getProfile().getWallet().getPaymentInstruments();
    var paymentInstrumentIterator = paymentInstruments.iterator();

    while (paymentInstrumentIterator.hasNext()) {
        var cpi = paymentInstrumentIterator.next();
        if (cpi.creditCardNumberLastDigits == cardNumber && cpi.creditCardHolder == cardName && cpi.creditCardType == cardType) {
            HookMgr.callHook('ordergroove.payment', 'paymentUpdate', customer, cpi);
            break;
        }
    }

    return next();
});

module.exports = server.exports();
