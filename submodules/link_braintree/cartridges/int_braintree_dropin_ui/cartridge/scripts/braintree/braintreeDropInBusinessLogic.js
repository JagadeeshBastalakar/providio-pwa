'use strict'

var SystemObjectMgr = require('dw/object/SystemObjectMgr');
var ArrayList = require('dw/util/ArrayList');

var btBusinessLogic = require('*/cartridge/scripts/braintree/braintreeAPI/braintreeBusinessLogic');

var braintreeDropInBusinessLogic = {};

/**
 * Returns the customers payment methods from Braintree
 * @returns {Object} A payment methods object
 */
 braintreeDropInBusinessLogic.getCustomerPaymentMethods = function () {

    var customerResponse = btBusinessLogic.getBraintreeCustomer(customer);
    var paymentMethods = null;

    if (!customerResponse.error) {
        paymentMethods = customerResponse.customerData[0].node.paymentMethods;
    }

    return paymentMethods;
}

/**
 * Returns the customers orders from Braintree due to selected payment method 
 * @param {string} paymentMethodName a payment methods name
 * @returns {Array} list of customers' orders due to selected payment method 
 */
function filterOrdersByPaymentMethod (paymentMethodName) {
    var orders = SystemObjectMgr.querySystemObjects('Order', 'custom.isBraintree = {0}', 'orderNo desc', true);
    var filteredOrders = new ArrayList();
    var order = null;

    while (orders.hasNext()) {
        order = orders.next();
        if (order.getPaymentInstruments(paymentMethodName).length) {
            filteredOrders.push(order);
        }
    }

    return filteredOrders.toArray();
}

/**
 * Returns the current customer's orders from the orders array
 * @param {Object} customerProfile a current customer profile object
 * @param {Array} orders an orders array
 * @returns {Array} list of the current customer's orders
 */
function filterOrdersByCustomer (customerProfile, orders) {
    return orders.filter(order => order.customerEmail === customerProfile.email);
}

/**
 * Returns the orders with allowed statuses from the orders array
 * @param {Array} orders an orders array
 * @returns {Array} list of the orders with allowed statuses
 */
function filterOrdersByStatus (orders) {
    var allowedBraintreePaymentStatuses = ['AUTHORIZED'];
    return orders.filter(order => allowedBraintreePaymentStatuses.includes(order.custom.braintreePaymentStatus))
}

/**
 * Returns true/false if payment method removal allowed/disallowed for current customer
 * @param {Object} profile current customer object
 * @param {string} paymentMethodId payment method ID
 * @returns {boolean} true/false if payment method removal allowed/disallowed for current customer
 */
braintreeDropInBusinessLogic.currentCustomerPaymentMethodRemovalVerification = function (profile, paymentMethodId) {
    var isRemovingAllowed = true;

    if (empty(profile) || empty(paymentMethodId)) {
        return isRemovingAllowed
    }

    var creditCardOrders = filterOrdersByPaymentMethod(paymentMethodId);

    if (!empty(creditCardOrders)) {
        var curentCustomerCreditCardOrders = filterOrdersByCustomer(profile, creditCardOrders);

        if (empty(curentCustomerCreditCardOrders)) { return isRemovingAllowed };
        
        var curentCustomerCreditCardOrdersSortedByStatuses = filterOrdersByStatus(curentCustomerCreditCardOrders);

        if (!empty(curentCustomerCreditCardOrdersSortedByStatuses)) { isRemovingAllowed = false };
    }

    return isRemovingAllowed;
}

module.exports = braintreeDropInBusinessLogic;