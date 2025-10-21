'use strict';

var base = module.superModule;

/**
 * PayPal form processor:
 * - Validating basket amount
 * - Updating Shipping Address (only from Cart Checkout)
 * - Adding paymentMethod to viewData
 * - Updating Billing Form
 *
 * @param {Object} req the request object
 * @param {Object} paymentForm - the payment form
 * @param {Object} viewFormData - object contains billing form data
 * @returns {Object} an object that has payment information
 */
function processForm(req, paymentForm, viewFormData) {
    var baseProcesForm = base.processForm(req, paymentForm, viewFormData);
    var BasketMgr = require('dw/order/BasketMgr');
    var ShippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
    var currentBasket = BasketMgr.getCurrentBasket();
    var fromCart = (req.querystring || {}).fromCart;
    var Transaction = require('dw/system/Transaction');
    if (fromCart) {
        Transaction.wrap(function () {
            var customerdPPAddress = req.httpParameterMap.braintreePaypalShippingAddress.stringValue;
            var shippingData = {
                address: customerdPPAddress
            };
            var shipment = currentBasket.getDefaultShipment();
            if (shipment && !shipment.shippingMethod) {
                ShippingHelper.selectShippingMethod(shipment, shippingData.shippingMethod);
            }
        })
    }
    return baseProcesForm;

}

exports.processForm = processForm;
