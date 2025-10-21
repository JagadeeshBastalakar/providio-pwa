'use strict';

/**
 * Authorizes a payment using a gift certificate. The payment is authorized by redeeming the gift certificate and
 * simply setting the order no as transaction ID.
 * @param {number} orderNumber - The current order's number
 * @param {dw.order.PaymentInstrument} paymentInstrument -  The payment instrument to authorize
 * @param {dw.order.PaymentProcessor} paymentProcessor -  The payment processor of the current payment method
 * @return {Object} returns an error object
 */
function Authorize(orderNumber, paymentInstrument, paymentProcessor) {
	var gcHelper = require('*/cartridge/scripts/giftcertificate/helper/gcHelper');
	var serverErrors = [];
	var fieldErrors = {};
	var error = false;
	var authorized = true;
	var Resource = require('dw/web/Resource');
	// Redeeming gift certificate.
	var result = gcHelper.gcAuthorize(orderNumber, paymentInstrument, paymentProcessor);
	if (result.error) {
		error = true;
		authorized = false;
		serverErrors.push(Resource.msg('error.technical', 'checkout', null));
	}

	return { fieldErrors: fieldErrors, serverErrors: serverErrors, error: error, authorized: authorized};
}

/**
 * Verifies that entered credit card information is a valid card. If the information is valid a
 * credit card payment instrument is created
 * @param {dw.order.Basket} basket Current users's basket
 * @param {Object} paymentInformation - the payment information
 * @return {Object} returns an error object
 */
function Handle(basket, paymentInformation) {
	var cardErrors = {};
	var serverErrors = [];
	return { fieldErrors: cardErrors, serverErrors: serverErrors, error: false };
}

exports.Authorize = Authorize;
exports.Handle = Handle;

