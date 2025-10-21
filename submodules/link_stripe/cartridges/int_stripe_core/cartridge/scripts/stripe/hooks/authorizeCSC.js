/* eslint-env es6 */
/* global dw */

'use strict';

const Logger = require('dw/system/Logger').getLogger('Stripe', 'stripe');
const Status = require('dw/system/Status');
const Transaction = require('dw/system/Transaction');
const PaymentTransaction = require('dw/order/PaymentTransaction');
const Order = require('dw/order/Order');
const Site = require('dw/system/Site');

/**
 * A hook to authorize credit/debit card payments.
 *
 *
 * @param {dw.order.Order} order - Order for which payment authorization needs
 *   to be processed.
 * @param {dw.order.OrderPaymentInstrument} paymentInstrument - Payment instrument
 *   to obtain authorization for.
 * @param {string} cvc - CVC code entered in CSC - this value is not passed
 *   as part of paymentInstrument object, which contains the remaining card
 *   details.
 * @return {sw.system.Status} - Status of the authorization, Status.OK should be
 *   returned only if it succeeded.
 */
exports.authorizeCreditCard = function (order, paymentInstrument, cvc) {
    try {
        const amount = paymentInstrument.paymentTransaction.amount;
        if (!amount.available) {
            throw new Error('paymentInstrument.amount not available');
        }

        var currentCurency = dw.util.Currency.getCurrency(amount.currencyCode);
        var multiplier = Math.pow(10, currentCurency.getDefaultFractionDigits());
        var orderAmount = Math.round(amount.value * multiplier);
        const stripeChargeCapture = Site.getCurrent().getCustomPreferenceValue('stripeChargeCapture');

        const stripe = require('*/cartridge/scripts/stripe/services/stripeService');

        var address = order.getBillingAddress();
        var billingDetails = {
            address: {
                city: address.city,
                country: address.countryCode.value,
                line1: address.address1,
                postal_code: address.postalCode,
                state: address.stateCode ? address.stateCode.value : ''
            }
        };

        if (order.customerEmail) {
            billingDetails.email = order.customerEmail;
        }
        if (address.fullName) {
            billingDetails.name = address.fullName;
        }
        if (address.phone) {
            billingDetails.phone = address.phone;
        }

        var stripeSourceID = paymentInstrument.custom.stripeSourceID;
        var stripeCustomerID = paymentInstrument.custom.stripeCustomerID;
        var isStripeSourceAndCustomerIDsExists = false;
        var paymentIntentPayload = {
            amount: orderAmount,
            currency: amount.currencyCode.toLowerCase(),
            description: 'MOTO transacion',
            metadata: {
                order_id: order.orderNo,
                site_id: Site.getCurrent().getID()
            },
            confirm: true
        };
        var paymentMethod;

        if (stripeSourceID && stripeCustomerID) {
            isStripeSourceAndCustomerIDsExists = true;
            paymentIntentPayload.customer = stripeCustomerID;
            paymentIntentPayload.payment_method = stripeSourceID;
        } else {
            paymentMethod = stripe.paymentMethods.create({
                type: 'card',
                card: {
                    number: paymentInstrument.creditCardNumber,
                    exp_month: paymentInstrument.creditCardExpirationMonth,
                    exp_year: paymentInstrument.creditCardExpirationYear,
                    cvc: cvc
                },
                billing_details: billingDetails
            });
            paymentIntentPayload.payment_method = paymentMethod.id;
        }

        var shipments = order.getShipments();
        if (shipments && dw.system.Site.getCurrent().getCustomPreferenceValue('includeShippingDetailsInPaymentIntentPayload')) {
            paymentIntentPayload.shipping = require('*/cartridge/scripts/stripe/helpers/checkoutHelper').getPaymentIntentShipmentPayload(shipments);
        }

        const paymentIntent = stripe.paymentIntents.create(paymentIntentPayload);

        var stripeAccountType = Site.getCurrent().getCustomPreferenceValue('stripeAccountType');
        var stripeAccountId = Site.getCurrent().getCustomPreferenceValue('stripeAccountId');
        paymentInstrument.custom.stripePRUsed = false;
        paymentInstrument.custom.stripeSourceID = paymentIntent.id;
        paymentInstrument.paymentTransaction.custom.stripeAccountType = stripeAccountType.value;
        if (isStripeSourceAndCustomerIDsExists) {
            paymentInstrument.custom.stripeCustomerID = stripeCustomerID;
        } else {
            var newStripeCustomer = stripe.customers.create({
                email: order.customerEmail,
                name: order.billingAddress.firstName + ' ' + order.billingAddress.lastName
            });
            paymentInstrument.custom.stripeCustomerID = newStripeCustomer.id;
        }
        paymentInstrument.custom.stripeSavePaymentForReAuthorise = true;
        paymentInstrument.custom.stripeSavePaymentInstrument = false;
        paymentInstrument.paymentTransaction.custom.stripeOrderNumber = session.privacy.stripeOrderNumber;
        paymentInstrument.paymentTransaction.custom.stripeAccountId = stripeAccountId;
        order.custom.stripePaymentIntentID = paymentIntent.id;
        order.custom.stripeRiskLevel = paymentIntent.charges.data[0].outcome.risk_level;
        order.custom.stripeRiskScore = paymentIntent.charges.data[0].outcome.risk_score;

        if (paymentIntent.status === 'succeeded'
         || (paymentIntent.status === 'requires_capture' && !stripeChargeCapture)) {
            Transaction.wrap(function () {
                if (paymentIntent.id) {
                    paymentInstrument.getPaymentTransaction().setTransactionID(paymentIntent.id); // eslint-disable-line
                }

                if (paymentIntent.status === 'succeeded') {
                    order.setPaymentStatus(Order.PAYMENT_STATUS_PAID);
                    paymentInstrument.getPaymentTransaction().setType(PaymentTransaction.TYPE_CAPTURE);
                } else {
                    paymentInstrument.getPaymentTransaction().setType(PaymentTransaction.TYPE_AUTH);
                }
            });
        } else {
            throw new Error('Transaction auhtorization was not successful');
        }
    } catch (e) {
        var m = e.message;
        if (e.callResult) {
            var o = JSON.parse(e.callResult.errorMessage);
            m = o.error.message;
        }
        Logger.error('Error: {0}', e.message);
        return new Status(Status.ERROR, m);
    }

    return new Status(Status.OK);
};

/**
 * A hook to authorize all payment methods other than credit/debit card.
 *
 * Hosted payment page is not to be supported by the cartridge. The following
 * page gives details as to how to customize it if it is ever to
 * be added:
 * https://documentation.b2c.commercecloud.salesforce.com/DOC1/index.jsp?topic=%2Fcom.demandware.dochelp%2FCustomerServiceCenter%2FConfiguringAHostedPaymentPage.html&cp=0_10_12_0
 *
 * @param {dw.order.Order} order - Order for which payment authorization needs
 *   to be processed.
 * @param {dw.order.OrderPaymentInstrument} paymentInstrument - Payment instrument
 *   to obtain authorization for.
 * @return {sw.system.Status} - Status of the authorization, Status.OK should be
 *   returned only if it succeeded.
 */
exports.authorize = function (order, paymentInstrument) { // eslint-disable-line
    return new Status(Status.ERROR, 'Not supported');
};
