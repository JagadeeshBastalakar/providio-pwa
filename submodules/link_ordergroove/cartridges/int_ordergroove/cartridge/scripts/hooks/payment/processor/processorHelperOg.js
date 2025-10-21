var HookMgr = require('dw/system/HookMgr');
var PaymentInstrument = require('dw/order/PaymentInstrument');

var prefs = require('*/cartridge/config/braintreePreferences');
var braintreeConstants = require('*/cartridge/scripts/util/braintreeConstants');
var {
    getCustomerId
} = require('*/cartridge/scripts/braintree/helpers/customerHelper');
var {
    getAmountPaid,
    createShippingAddressData,
    getOrderLevelDiscountTotal,
    getLineItems,
    getMerchantAccountID
} = require('*/cartridge/scripts/braintree/helpers/paymentHelper');

/**
 * Returns a prepared custom fields string
 * @param {dw.order.Order} order Order
 * @param {dw.order.OrderPaymentInstrument} paymentInstrument Order payment instrument
 * @return {string} custom fields string
 */
function getCustomFields(order, paymentInstrument) {
    var paymentProcessorId = paymentInstrument.getPaymentTransaction().getPaymentProcessor().ID;
    var prefsCustomFields = prefs.customFields;
    var hookMethodName = paymentProcessorId.split('_')[1].toLowerCase();
    var resultStr = '';
    var cfObject = {};

    for (var fName in prefsCustomFields) {
        var fArr = prefsCustomFields[fName].split(':');
        cfObject[fArr[0]] = fArr[1];
    }

    if (HookMgr.hasHook('braintree.customFields')) {
        var cfs = HookMgr.callHook('braintree.customFields', hookMethodName, { order: order, paymentInstrument: paymentInstrument });
        for (var field in cfs) {
            cfObject[field] = cfs[field];
        }
    }

    for (var field2 in cfObject) {
        resultStr += '<' + field2 + '>' + cfObject[field2] + '</' + field2 + '>';
    }

    return resultStr;
}

/** Returns a three-letter abbreviation for this Locale's country, or an empty string if no country has been specified for the Locale
 *
 * @param {string} localeId locale id
 * @return {string} a three-letter abbreviation for this lLocale's country, or an empty string
 */
function getISO3Country(localeId) {
    return require('dw/util/Locale').getLocale(localeId).getISO3Country();
}

/**
 * Create Base Sale Transaction Data
 * @param  {dw.order.Order} order Order
 * @param {dw.order.OrderPaymentInstrument} paymentInstrument Order payment instrument
 * @param {Object} prefsData preferencies data settings
 * @returns {Object} data fields
 */
function createBaseSaleTransactionData(order, paymentInstrument, prefsData) {
    var data = {
        orderId: order.getOrderNo(),
        amount: getAmountPaid(order).getValue(),
        currencyCode: order.getCurrencyCode(),
        customFields: getCustomFields(order, paymentInstrument),
        options: {
            submitForSettlement: prefsData.isSettle
        },
        merchantAccountId: getMerchantAccountID(order.getCurrencyCode())
    };

    if (paymentInstrument.creditCardToken) {
        data.customerId = null;
        data.paymentMethodToken = paymentInstrument.creditCardToken;
    }

    if (prefsData.isL2L3) {
        var orderShippingAddress = order.getDefaultShipment().getShippingAddress();
        var shipping = createShippingAddressData(orderShippingAddress);
        var orderLocale = order.getCustomerLocaleID();
        var orderCountry = orderLocale.split('_')[1];
        var orderCountryToLowCase = orderCountry ? orderCountry.toLowerCase() : null;
        var customerShippingAddressCountry = shipping.countryCode.toLowerCase();

        if (orderCountryToLowCase === customerShippingAddressCountry) {
            shipping.countryCode = getISO3Country(order.getCustomerLocaleID());
        }

        data.shipping = shipping;
        data.taxAmount = order.getTotalTax().toNumberString();

        if (paymentInstrument.paymentMethod != braintreeConstants.PAYMENT_METHOD_ID_PAYPAL) {
            data.shippingAmount = order.getShippingTotalPrice().toNumberString();
            data.discountAmount = getOrderLevelDiscountTotal(order);
            data.lineItems = getLineItems(order);
        }
    }

    return data;
}

module.exports = {
    createBaseSaleTransactionData: createBaseSaleTransactionData
};
