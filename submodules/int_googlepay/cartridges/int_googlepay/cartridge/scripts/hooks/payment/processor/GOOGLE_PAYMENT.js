'use strict';

/**
 * Controller that renders the home page.
 *
 * @module controllers/GoogePay
 */

var BasketMgr = require('dw/order/BasketMgr');
var Transaction = require('dw/system/Transaction');
var Money = require('dw/value/Money');

/**
 * Export the publicly available controller methods
 * @param {string} orderNumber order number
 * @param {dw.order.paymentInstrument} paymentInstrument to be authorized
 * @param {dw.order.paymentProcessor} paymentProcessor to be delegated to payment instrument
 * @returns {Object} object with error/authorization status
 */
function authorize(orderNumber, paymentInstrument, paymentProcessor) {
    var serverErrors = [];
    var fieldErrors = {};
    var error = false;

    Transaction.wrap(function () {
        paymentInstrument.paymentTransaction.transactionID = orderNumber;
        paymentInstrument.paymentTransaction.paymentProcessor = paymentProcessor;
    });
    return { fieldErrors: fieldErrors, serverErrors: serverErrors, error: error };
}

/**
 * Creates affirm payment method and sets session custom data
 * @returns {Object} status object
 */
function handle(currentBasket, paymentInfo, paymentMethodID) {
    var serverErrors = [];
    var fieldErrors = {};
    var error = false;
    var basket = BasketMgr.getCurrentBasket();
    Transaction.wrap(function () {
        // Add basket currency, credit card payment instrument, and payment transaction
        basket.removeAllPaymentInstruments();
        var amount = new Money(basket.getAdjustedMerchandizeTotalPrice().getValue(), basket.currencyCode);
        basket.createPaymentInstrument(paymentMethodID, amount);
    });
    return { fieldErrors: fieldErrors, serverErrors: serverErrors, error: error };
}

/**
 * Export the publicly available controller methods
 * @param {string} orderNumber order number
 * @param {dw.order.paymentInstrument} paymentInstrument to be authorized
 * @param {dw.order.paymentProcessor} paymentProcessor to be delegated to payment instrument
 * @returns {Object} object with error/authorization status
 */
function paymentAuthorize(formData,order) {
    var Logger = require('dw/system/Logger');

    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
    var merchantAccount = corePreferences.getPreference('Adyen_merchantCode');
    var googlepayPayment = require('*/cartridge/scripts/service/googlepayPayment');
    var resData;
    try {
        var reqData = googlepayPayment.googlepayRequestData(order.orderNo, order, formData, merchantAccount);
        resData = googlepayPayment.googlepayPaymentRequest(reqData);
    }
    catch (e) {
        Logger.error('error in googlepay - {0}. error-stack-{1}', e.message, e.stack);
    }

    return resData;
}

exports.Handle = handle;
exports.Authorize = authorize;
exports.PaymentAuthorize = paymentAuthorize;
