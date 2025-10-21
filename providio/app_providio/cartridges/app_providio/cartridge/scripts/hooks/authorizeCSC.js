'use strict';


var Status = require('dw/system/Status');
var Resource = require('dw/web/Resource');
var Transaction = require('dw/system/Transaction');
var Order = require('dw/order/Order');
var Site = require('dw/system/Site');

/**
 * Authorizes the payment when we try place an order from CSC.
 * @param {dw.order.Order} order - The order object to be placed
 * @param {dw.order.PaymentInstrument} orderPaymentInstrument -  The payment instrument to authorizedw
 * @param {cvn} cvv - CVV of the card which we gave in CSC.
 * @return {Object} returns an status object
 */
function authorizeCreditCard(order, orderPaymentInstrument, cvn) {
    var checkoutHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
    var paymentProvider = Site.getCurrent().getCustomPreferenceValue('paymentProvider');
	var proceedToCheckout = true;

    //Braintree token generation
	if (paymentProvider.value === 'braintree') {
		proceedToCheckout = false;
		var obj = require('*/cartridge/scripts/query/queries');
        var braintreeApiCalls = require('*/cartridge/scripts/braintree/braintreeAPI/braintreeApiCalls');
        var creditCard = {};
        creditCard.number = orderPaymentInstrument.creditCardNumber;
        creditCard.expirationMonth = orderPaymentInstrument.creditCardExpirationMonth;
        creditCard.expirationYear = orderPaymentInstrument.creditCardExpirationYear;
        creditCard.cvv = cvn;
        creditCard.cardholderName = orderPaymentInstrument.creditCardHolder;
        const graphQLRequestData = obj.addVariables(
            'tokenizeCreditCard', {
                input: {
                    creditCard: creditCard
                }
            }
        );
		try {
            const btServiceRepsonse = braintreeApiCalls.call(graphQLRequestData);
			 if (btServiceRepsonse && !btServiceRepsonse.error && (btServiceRepsonse.data && btServiceRepsonse.data.tokenizeCreditCard && btServiceRepsonse.data.tokenizeCreditCard.token)) {
				proceedToCheckout = true;
                Transaction.wrap(function () {
                    orderPaymentInstrument.custom.braintreePaymentMethodNonce = btServiceRepsonse.data.tokenizeCreditCard.token;
                });
			 } else if (btServiceRepsonse && btServiceRepsonse.errorCode && btServiceRepsonse.errorCode === 'timeout_error') {
                return new Status(Status.ERROR, Resource.msg('braintree.error.CLIENT_REQUEST_TIMEOUT', 'locale', null));
            } else {
                return new Status(Status.ERROR, Resource.msg('csc.invalid.credit.card', 'checkout', null));
            }
		} catch (e) {
			return new Status(Status.ERROR, Resource.msg('braintree.error.INSTANTIATION_OPTION_REQUIRED', 'locale', null));
		}
	}

    // Adyen payments
    if (paymentProvider.value === 'adyen') {
        var paymentData = {
            paymentMethod: {
                type: "scheme",
                number: orderPaymentInstrument.creditCardNumber,
                expiryMonth: orderPaymentInstrument.creditCardExpirationMonth,
                expiryYear: orderPaymentInstrument.creditCardExpirationYear,
                cvc: cvn,
                holderName: orderPaymentInstrument.creditCardHolder,
            },
        };
        orderPaymentInstrument.custom.adyenPaymentData = JSON.stringify(paymentData);
        
    }
	if (proceedToCheckout && paymentProvider.value != 'stripe') {
        var handlePaymentResult
		try {
            if (paymentProvider.value !== 'salesforce') {
                handlePaymentResult = checkoutHelpers.handlePayments(order, order.orderNo, true);
            } else {
                var paymentHelpers = require('*/cartridge/scripts/helpers/paymentHelpers');
                var BasketMgr = require('dw/order/BasketMgr');
                var SalesforcePaymentsMgr = require('dw/extensions/payments/SalesforcePaymentsMgr');
                var basket = BasketMgr.createBasketFromOrder(order);
                var data = {
                    zoneId : 'default',
                    paymentMethodType: 'card',
                    stripeCustomerRequired: true,
                    statementDescriptor: null,
                    cardCaptureAutomatic: false
                }
                var result = Transaction.wrap(function () {
                    return paymentHelpers.preparePaymentIntent(basket, data.zoneId, data.paymentMethodType,
                        data.stripeCustomerRequired, data.statementDescriptor, data.cardCaptureAutomatic);
                });
                if (result.error) {
                    return new Status(Status.ERROR, Resource.msg('csc.invalid.credit.card', 'checkout', null));
                }
                var paymentIntent = result.getDetail('paymentintent');
                var handlePaymentResult = SalesforcePaymentsMgr.updatePaymentIntent(paymentIntent, null, null, order.orderNo, {});
                orderPaymentInstrument.paymentTransaction.amount = paymentIntent.amount;
                orderPaymentInstrument.paymentTransaction.transactionID = paymentIntent.ID;
            }
            if (handlePaymentResult.error) {
                return new Status(Status.ERROR, Resource.msg('csc.invalid.credit.card', 'checkout', null));
            }
            
            // Setting the order status
            Transaction.wrap(function () {
                if (order) {
                    order.setConfirmationStatus(Order.CONFIRMATION_STATUS_CONFIRMED);
                    order.setExportStatus(Order.EXPORT_STATUS_READY);
                    if (paymentProvider.value === "adyen") {
                        orderPaymentInstrument.custom.adyenPaymentData = "";
                    }
                } else {
                    return new Status(Status.OK);
                }
            });
        } catch (e) {
			return new Status(Status.ERROR, Resource.msg('csc.invalid.credit.card', 'checkout', null));
		}
	}
}
module.exports = {
    authorizeCreditCard: authorizeCreditCard
};
