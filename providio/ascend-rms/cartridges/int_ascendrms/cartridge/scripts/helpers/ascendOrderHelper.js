'use strict';

var Site = require('dw/system/Site');
var Money = require('dw/value/Money');
var StoreMgr = require('dw/catalog/StoreMgr');

/**
 * Build shipping/billing address object based on Order
 *
 * @param {dw.order.Order}  order Order
 * @param {String} type It can be either 'shipping' or 'billing'
 * @returns {Object} simple object contained address data
 */
function getAddressDetails(order, type) {
    var address;
    if (type == 'shipping') {
        address = order.defaultShipment.shippingAddress;
    } else if (type == 'billing') {
        address = order.billingAddress;
    }

    return {
        'firstName': address.firstName,
        'lastName': address.lastName,
        'email': order.customerEmail,
        'phone': address.phone.replace(/[&\/\\#,+()$~%'":*?<>{}|-]/g, ''),
        'street': address.address1,
        'street2': address.address2,
        'locality': address.city,
        'region': address.stateCode,
        'postalCode': address.postalCode,
        'countryName': address.countryCode.displayValue,
        'countryCode': address.countryCode.displayValue
    };
}

/**
 * Build items object based on Order
 *
 * @param {dw.order.Order}  order Order
 * @returns {Object} simple object contained item data
 */
function getItemsDetails(order) {
    var items = [];

    order.productLineItems.toArray().forEach(lineItem => {
        var adjustedUnitPrice;
        var adjustedTaxPrice;
        
        adjustedUnitPrice = lineItem.proratedPrice.divide(lineItem.quantityValue);
        adjustedTaxPrice = lineItem.adjustedTax;

        items.push({
            'name': lineItem.productName,
            'upc': lineItem.product.UPC,
            'price': adjustedUnitPrice.valueOrNull,
            'quantity': lineItem.quantityValue,
            'taxes': [{
                'taxType': lineItem.taxClassID,
                'amount': adjustedTaxPrice.valueOrNull,
                'rate': lineItem.taxRate
            }]
        });
    });

    return items;
}

/**
 * Build shipping items object based on Order
 *
 * @param {dw.order.Order}  order Order
 * @returns {Object} simple object contained Shipping data
 */
function getShippingDetails(order) {
    var shipment = order.defaultShipment
    var items = [];

    shipment.shippingLineItems.toArray().forEach(lineItem => {
        items.push({
            'shippingType': shipment.shippingMethod.displayName,
            'carrier': shipment.shippingMethod.description,
            'amount': shipment.shippingTotalPrice.valueOrNull,
            'taxes': [{
                'taxType': lineItem.taxClassID,
                'amount': lineItem.adjustedTax.valueOrNull,
                'rate': lineItem.taxRate
            }]
        });
    });

    return items;
}

/**
 * Build payment object based on Order
 *
 * @param {dw.order.Order}  order Order
 * @returns {Object} simple object contained payment data
 */
function getPaymentData(order) {
    var items = [];

    order.paymentInstruments.toArray().forEach(paymentInstrument => {
        items.push({
            'amount': paymentInstrument.paymentTransaction.amount.valueOrNull,
            'paymentType': paymentInstrument.paymentMethod
        });
    });

    return items;
}

/**
 * Get order details
 *
 * @param {dw.order.Order}  order Order
 * @returns {string} order data object in JSON format
 */
function orderDetails(order) {
    var shipment = order.defaultShipment;
    var storeId = order && order.custom && order.custom.fromStoreId;
    var ascend_LocationId = Site.current.getCustomPreferenceValue('ascend_LocationId');
    if (storeId) {
        var store = StoreMgr.getStore(storeId);
        if (store && store.custom && store.custom.ascend_LocationId) {
            ascend_LocationId = store.custom.ascend_LocationId;
        }
    }
    return {
        'id': order.orderNo,
        'currencyCode': order.currencyCode,
        'taxesRemitted': order.totalTax.available ? 'false' : 'true',
        'dealerId': Site.current.getCustomPreferenceValue('ascend_DealerId'),
        'locationId': ascend_LocationId,
        'testOrder': Site.current.getCustomPreferenceValue('ascend_IsTestOrder'),
        'shippingAddress': this.getAddressDetails(order, 'shipping'),
        'billingAddress': this.getAddressDetails(order, 'billing'),
        'items': this.getItemsDetails(order),
        'webSaleId': order.orderNo,
        'webSaleType' : shipment.shippingMethod.displayName == 'Store Pickup' ? 0 : 2,
        'shippingLines': this.getShippingDetails(order),
        'payments': this.getPaymentData(order)
    };
}

module.exports = {
    getAddressDetails: getAddressDetails,
    getItemsDetails: getItemsDetails,
    getShippingDetails: getShippingDetails,
    getPaymentData: getPaymentData,
    orderDetails: orderDetails
};