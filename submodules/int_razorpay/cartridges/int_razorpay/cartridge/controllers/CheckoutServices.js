
'use strict';

/* eslint-disable */
var server = require('server');
server.extend(module.superModule);
var Transaction = require('dw/system/Transaction');
var collections = require('*/cartridge/scripts/util/collections');
var OrderMgr = require('dw/order/OrderMgr');

/**
 * This route is extended to handle and store the deails of razorpay payment
 * Razorpay feature
*/
server.append('PlaceOrder', server.middleware.https, function (req, res, next) {
    var razorpayPaymentId = req.form.razorpay_payment_id;
    var razorpayOrderId = req.form.razorpay_order_id;
    var razorpaySignature = req.form.razorpay_signature;
    var viewData = res.getViewData();

    if (viewData && !viewData.error && viewData.orderID) {
        Transaction.wrap(function () {
            var order = OrderMgr.getOrder(viewData.orderID);
            if (order && razorpayPaymentId && razorpayOrderId && razorpaySignature) {
                order.custom.razorpayPaymentId = razorpayPaymentId;
                order.custom.razorpayOrderId = razorpayOrderId;
                order.custom.razorpaySignature = razorpaySignature;
                var paymentInstruments = order.getPaymentInstruments();
                collections.forEach(paymentInstruments, function (instrument) {
                    if (instrument.paymentMethod === 'RazorPay') {
                        var paymentTransaction = instrument.getPaymentTransaction();
                        if (paymentTransaction && paymentTransaction.custom) {
                            paymentTransaction.custom.razorpayPaymentId = razorpayPaymentId;
                            paymentTransaction.custom.razorpayOrderId = razorpayOrderId;
                            paymentTransaction.custom.razorpaySignature = razorpaySignature;
                        }
                    }
                });
            }
        });
    }
    return next();
});

module.exports = server.exports();
