'use strict';

var {
    updateShippingAddress,
    updateBillingForm,
    getBillingAddressFromStringValue
 } = require('~/cartridge/scripts/hooks/payment/processor/processorHelper');

/**
 * ApplePay form processor:
 * Updating Shipping Address (only from Cart Checkout)
 * Adding paymentMethod to viewData
 *
 * @param {Object} req the request object
 * @param {Object} paymentForm - the payment form
 * @param {Object} viewFormData - object contains billing form data
 * @returns {Object} an object that has payment information
 */
function processForm(req, paymentForm, viewFormData) {
    var BasketMgr = require('dw/order/BasketMgr');
    var currentBasket = BasketMgr.getCurrentBasket();
    var fromCart = (req.querystring || {}).fromCart;
    var viewData = viewFormData;
    var usingMultiShipping = false; // Current integration support only single shipping
    var httpParameterMap = req.httpParameterMap;

    // All needed parameters for billing address update
    var updateBillingObject = {
        data: {
            req: req,
            paymentForm: paymentForm,
            viewData: viewData
        },
        nonce: httpParameterMap.braintreeApplePayNonce.stringValue,
        billingAddress: getBillingAddressFromStringValue(httpParameterMap.braintreeApplePayBillingAddress)
    };

    req.session.privacyCache.set('usingMultiShipping', usingMultiShipping);

    viewData.paymentMethod = {
        value: paymentForm.paymentMethod.value
    };

    // Shipping handling
    if (fromCart) {
        updateShippingAddress(req.httpParameterMap.braintreeApplePayShippingAddress.stringValue, currentBasket.getDefaultShipment());
    }

    // Handle Billing Form
    // To be update when customer changed a billing address of session account on billing page
    updateBillingForm(updateBillingObject);

    return {
        error: false,
        viewData: viewData
    };
}

exports.processForm = processForm;
