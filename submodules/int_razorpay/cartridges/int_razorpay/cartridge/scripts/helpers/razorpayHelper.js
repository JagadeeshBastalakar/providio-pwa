'use strict';
/**
 * Helper function to create a Razorpay order by calling the Razorpay service.
 * @module createRazorpayOrder
 * @param {dw.order.Basket} currentBasket - The current user's basket object
 * @returns {Object} - Returns the Razorpay order object on success or an error object on failure
 */
function createRazorpayOrder(currentBasket) {
    var razorpayService = require('*/cartridge/scripts/services/razorpayService');
    var reqObj = {
        "amount": Math.round(currentBasket.totalGrossPrice.value * 100),
        "currency": "INR",
    }
    var razorpayServiceRequest = razorpayService.sendRequest();
    var razorpayResponse = razorpayServiceRequest.call(reqObj)
    if(!razorpayResponse || razorpayResponse.status !== 'OK') {
        return { error: true, message: 'Failed to create Razorpay order' };
    }
    return razorpayResponse.object;
}

module.exports = {
    createRazorpayOrder : createRazorpayOrder
}