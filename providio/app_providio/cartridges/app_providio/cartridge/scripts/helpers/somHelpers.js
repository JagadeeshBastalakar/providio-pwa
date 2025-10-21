'use strict';

var base = module.superModule;

/**
 * From the given SOM OrderSummary response, create mapping objects for these order relationships
 *   OrderSummary and OrderItemSummary
 *   OrderSummary and OrderDeliveryGroupSummary
 *   OrderSummary and OrderPaymentSummary
 *  This function will return a brand new object containing the different mappings.
 *
 * @param {Object} somOrderSummaries - The OrderSummary response from the SOM composite request
 *                                     containing an array of order summary.
 * @param {Object} somOrderPayment - The OrderPayment response from the SOM composite request
 *                                     containing an array of order payment information.
 * @returns {Object} a object containing multiple objects for mapping order summary information
 *                   OrderSummaryId: OrderItemSummary objects
 *                                   OrderItemSummaryId: OrderItemSummary object
 *                   OrderSummaryId: OrderDeliveryGroupSummary objects
 *                                   OrderDeliveryGroupSummaryId: OrderDeliveryGroupSummary object
 *                   OrderSummaryId: OrderPaymentSummary objects
 *                                   OrderPaymentSummaryID: OrderPaymentSummary object
 */
base.createOrderSummaryMapObjects = function (somOrderSummaries, somOrderPayment) {
    var orderSummaries = {};
    var orderSummaryToOrderItemSummaries = {};
    var orderSummaryToOrderDeliveryGroupSummaries = {};
    var orderSummaryToOrderPaymentSummaries = {};

    somOrderSummaries.body.records.forEach(function (somOrderSummary) {
        orderSummaries['_' + somOrderSummary.Id] = somOrderSummary;

        // Create mapping for orderItemSummary
        var orderItemSummaries = {};
        somOrderSummary.OrderItemSummaries.records.forEach(function (orderItemSummary) {
            orderItemSummaries['_' + orderItemSummary.Id] = orderItemSummary;
        });
        orderSummaryToOrderItemSummaries['_' + somOrderSummary.Id] = orderItemSummaries;

        // Create mapping for orderDeliveryGroupSummary
        var orderDeliveryGroupSummaries = {};
        somOrderSummary.OrderDeliveryGroupSummaries.records.forEach(function (orderDeliveryGroupSummary) {
            orderDeliveryGroupSummaries['_' + orderDeliveryGroupSummary.Id] = orderDeliveryGroupSummary;
        });
        orderSummaryToOrderDeliveryGroupSummaries['_' + somOrderSummary.Id] = orderDeliveryGroupSummaries;
        try {
            // Create mapping for orderPaymentSummary
            if (somOrderPayment) {
                var orderPaymentSummaries = {};
                somOrderPayment.body.records.forEach(function (orderPaymentSummary) {
                    orderPaymentSummaries['_' + orderPaymentSummary.Id] = orderPaymentSummary;
                });
                orderSummaryToOrderPaymentSummaries['_' + somOrderSummary.Id] = orderPaymentSummaries;
            }
        } catch (error) {
            require('dw/system/Logger').info('[somHelpers.js] \n 1) Error Message: {0} \n 2) Error{1}', error.message, error.stack);
        }
    });

    return {
        orderSummaries: orderSummaries,
        orderSummaryToOrderItemSummaries: orderSummaryToOrderItemSummaries,
        orderSummaryToOrderDeliveryGroupSummaries: orderSummaryToOrderDeliveryGroupSummaries,
        orderSummaryToOrderPaymentSummaries: orderSummaryToOrderPaymentSummaries
    };
}

/**
 *
 * @param {Object} config - an object cotaining information to create the list of fulfill items
 * @property {string} somOrderSummaryId - SOM order Summary ID
 * @property {Array} somApiFulfillmentOrder - SOM FulfillmentOrder object (contains line items)
 * @property {string} currencyCode - the currencyCode
 * @property {Array} somOrderToOrderItemSummariesMap - a map of SOM orderSummaryId to OrderItemSummaries
 * @returns {Array} - an array of fulfilled order items
 */
base.getFulfillOrderLineItems = function (config) {
    var hasReturned = config.hasReturned;
    var hasReturnInitiated = config.hasReturnInitiated;
    var hasOrdered = config.hasOrdered;
    var currencyCode = config.currencyCode;
    var fulfillItems = config.somApiFulfillmentOrder && config.somApiFulfillmentOrder.FulfillmentOrderLineItems && config.somApiFulfillmentOrder.FulfillmentOrderLineItems.records;

    var fulfillOrderItems = [];
    var orderItemDetail;

    if (fulfillItems) {
        var utilHelpers = require('*/cartridge/scripts/helpers/utilHelpers');
        for (var i = 0, len = fulfillItems.length; i < len; i++) {
            var orderItemSummaryId = fulfillItems[i].OrderItemSummaryId;
            var order = config.somOrderToOrderItemSummariesMap['_' + config.somOrderSummaryId];
            var somOrderItemSummary = order['_' + orderItemSummaryId];

            orderItemDetail = {
                orderItemSummaryId: orderItemSummaryId,
                currencyCode: currencyCode,
                sfccProductId: somOrderItemSummary.ProductCode,
                fulfillmentOrderLineItemId: fulfillItems[i].Id,
                quantity: fulfillItems[i].Quantity,
                quantityAvailableToCancel: somOrderItemSummary.QuantityAvailableToCancel,
                quantityAvailableToFulfill: somOrderItemSummary.QuantityAvailableToFulfill,
                quantityAvailableToReturn: somOrderItemSummary.QuantityAvailableToReturn,
                quantityOrdered: somOrderItemSummary.QuantityOrdered,
                quantityCanceled: somOrderItemSummary.QuantityCanceled,
                quantityReturnInitiated: somOrderItemSummary.QuantityReturnInitiated,
                quantityReturned: somOrderItemSummary.QuantityReturned,
                totalPrice: fulfillItems[i].TotalPrice,
                quantityAvailableToReturnTotalPrice: utilHelpers.calculateTotalPrice(somOrderItemSummary.UnitPrice, fulfillItems[i].Quantity, currencyCode),
                price: somOrderItemSummary.UnitPrice
            };

            if (hasReturnInitiated) {
                // QuantityReturnInititated does not decrement when item goes into returned state. So we need to filter out items where
                // theres a returned count that exceeds the initiated count.
                if (orderItemDetail.quantityReturnInitiated > 0 && orderItemDetail.quantityReturned < orderItemDetail.quantityReturnInitiated) {
                    fulfillOrderItems.push(orderItemDetail);
                }
            } else if (hasReturned) {
                if (orderItemDetail.quantityReturned > 0) {
                    orderItemDetail.quantity = orderItemDetail.quantityReturned;
                    orderItemDetail.totalPrice = utilHelpers.calculateTotalPrice(orderItemDetail.price, orderItemDetail.quantity, currencyCode);
                    fulfillOrderItems.push(orderItemDetail);
                }
                // Return initiated items will still have a quantity and go into the Ordered state bucket unless we filter those out.
            } else if (hasOrdered) {
                if (orderItemDetail.quantity === 0) {
                    fulfillOrderItems.push(orderItemDetail);
                }
            } else if (orderItemDetail.quantity > 0 && orderItemDetail.quantityReturnInitiated < orderItemDetail.quantity) {
                fulfillOrderItems.push(orderItemDetail);
            }
        }
    }

    return fulfillOrderItems;
}

module.exports = base;