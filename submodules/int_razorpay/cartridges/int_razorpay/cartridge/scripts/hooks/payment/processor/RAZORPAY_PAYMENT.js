'use strict';

/**.
 * @module controllers/razorpay
 */

var BasketMgr = require('dw/order/BasketMgr');
var Resource = require('dw/web/Resource');
var Transaction = require('dw/system/Transaction');
var razorpayUtils = require('*/cartridge/scripts/razorpayUtils');

/**
 * Authorize Payment
 *
 * @param {dw.order.Order.orderNo} orderNumber Order No
 * @param {dw.order.PaymentInstrument} paymentInstrument payment instrument instance
 * @param {dw.order.PaymentProcessor} paymentProcessor payment processor instance
 * @returns {Object} authorize response
 */
function Authorize(orderNumber, paymentInstrument, paymentProcessor) {
    var serverErrors = [];
    var fieldErrors = {};
    var error = false;

    try {
        Transaction.wrap(function () {
            paymentInstrument.paymentTransaction.setTransactionID(orderNumber);
            paymentInstrument.paymentTransaction.setPaymentProcessor(paymentProcessor);
        });
    } catch (e) {
        error = true;
        serverErrors.push(
            Resource.msg('error.technical', 'checkout', null)
        );
    }

    return { fieldErrors: fieldErrors, serverErrors: serverErrors, error: error };
}

/**
 * Handle creating of payment instrument
 *
 * @returns {Object} response
 */
function Handle(paymentMethodID) {

    var basket = BasketMgr.getCurrentBasket();
    if (!basket) {
        return { error: true, serverErrors: ['No active basket found'] };
    }

    try {
        Transaction.wrap(function () {
            razorpayUtils.basket.createPaymentInstrument(basket);
            razorpayUtils.basket.updatePaymentInstrument(basket, paymentMethodID);
        });

        return { success: true, error: false };
    } catch (e) {
        return { error: true, serverErrors: ['Unexpected error occurred.'] };
    }
}


exports.Handle = Handle;
exports.Authorize = Authorize;
