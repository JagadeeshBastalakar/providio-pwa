'use strict';

var _super = module.superModule;

/**
 * Creates graphQl request data
 * @param {string} queryName query name
 * @param {Object} requestDataObj request data
 * @return {Object} prepared request data for graphQL call
 */
function createGraphQLCallRequest(queryName, requestDataObj) {
    var obj = require('*/cartridge/scripts/query/queries');
    return obj.addVariables(queryName, requestDataObj);
}

/**
 * Validates whether data object is not empty
 * @param {Object} data data object
 * @return {Object} data object or error
 */
function validateReqData(data) {
    if (empty(Object.keys(data))) {
        var Resource = require('dw/web/Resource');
        throw new Error(Resource.msg('braintree.error.empty.data', 'locale', null));
    }

    return data;
}

/**
 * Creates transaction based on passed parameters
 * @param {Object} data request data
 * @return {Object} response with created transaction data
 */
 _super.prototype.createTransaction = function (data) {
    var reqData = validateReqData(data);
    var prefs = require('*/cartridge/config/braintreePreferences');
    var braintreeApiCalls = require('*/cartridge/scripts/braintree/braintreeAPI/braintreeApiCalls');
    var braintreeConstants = require('*/cartridge/scripts/util/braintreeConstants');
    var paymentHelper = require('*/cartridge/scripts/braintree/helpers/paymentHelper');
    var BTServiceResponseHandlerModel = require('*/cartridge/models/btServiceResponseHandler');
    var btServiceResponseHandler = new BTServiceResponseHandlerModel();
    // Define which business logic will be executed
    var queryName = paymentHelper.defineCreateTransactionQueryName(reqData);
    var requestDataObj = {
        paymentMethodId: reqData.paymentMethodNonce || this.legacyIdConverter(reqData.paymentMethodToken, braintreeConstants.LEGACY_ID_TYPE_PAYMENT_METHOD),
        transaction: {
            amount: reqData.amount,
            merchantAccountId: reqData.merchantAccountId,
            orderId: reqData.orderId,
            riskData: {
                deviceData: reqData.deviceData
            },
            tax: {},
            shipping: {},
            channel: prefs.braintreeChannel
        }
    };

    if (!empty(reqData.customerId)) {
        requestDataObj.transaction.customerId = reqData.customerId;
    }
    if (!empty(reqData.vaultPaymentMethodAfterTransacting)) {
        requestDataObj.transaction.vaultPaymentMethodAfterTransacting = reqData.vaultPaymentMethodAfterTransacting;
    }
    if (!empty(reqData.shipping)) {
        requestDataObj.transaction.shipping.shippingAddress = reqData.shipping;
    }
    if (!empty(reqData.shippingAmount)) {
        requestDataObj.transaction.shipping.shippingAmount = reqData.shippingAmount;
    }
    if (!empty(reqData.descriptor)) {
        requestDataObj.transaction.descriptor = reqData.descriptor;
    }
    if (!empty(reqData.customFields)) {
        requestDataObj.transaction.customFields = reqData.customFields;
    }
    if (!empty(reqData.taxAmount)) {
        requestDataObj.transaction.tax.taxAmount = reqData.taxAmount;
    }
    if (!empty(reqData.discountAmount)) {
        requestDataObj.transaction.discountAmount = reqData.discountAmount;
    }
    if (!empty(reqData.lineItems)) {
        requestDataObj.transaction.lineItems = reqData.lineItems.filter(function (value) {
            return value.unitAmount > 0 && value.totalAmount > 0;
        });
    }

    var graphQLRequestData = createGraphQLCallRequest(queryName, { input: requestDataObj });
    var btServiceRepsonse = braintreeApiCalls.call(graphQLRequestData);
    var validatedResponse = btServiceResponseHandler.validateCreateTransactionResponse(btServiceRepsonse);
    
    return validatedResponse;
};
/**
 * Updates the Credit Card billing address on the Braintree side
 * @param {Object} data request data
 */
_super.prototype.updateCreditCardBillingAddress = function (data) {
    if (dw.system.Site.getCurrent().getCustomPreferenceValue('updateBillingAddressinBraintree')) {
        const customerHelper = require('*/cartridge/scripts/braintree/helpers/customerHelper');
        var braintreeApiCalls = require('*/cartridge/scripts/braintree/braintreeAPI/braintreeApiCalls');
        var braintreeConstants = require('*/cartridge/scripts/util/braintreeConstants');
        var BTServiceResponseHandlerModel = require('*/cartridge/models/btServiceResponseHandler');
        var btServiceResponseHandler = new BTServiceResponseHandlerModel();
        const reqData = validateReqData(data);
        const billingAddress = reqData.billingAddress;
        const splittedFullName = customerHelper.splitFullName(billingAddress.fullName);
        const graphQLRequestData = createGraphQLCallRequest(
            braintreeConstants.QUERY_NAME_UPDATE_CC_BILLING_ADDRESS,
            {
                input: {
                    paymentMethodId: reqData.paymentMethodId,
                    billingAddress: {
                        firstName: splittedFullName.firstName,
                        lastName: splittedFullName.lastName,
                        addressLine1: billingAddress.addressLine1,
                        extendedAddress: billingAddress.addressLine2,
                        locality: billingAddress.adminArea2,
                        region: billingAddress.adminArea1,
                        postalCode: billingAddress.postalCode,
                        countryCode: billingAddress.countryCode
                    }
                }
            }
        );
        const btServiceRepsonse = braintreeApiCalls.call(graphQLRequestData);

        btServiceResponseHandler.validateUpdateCCBillingAddressResponse(btServiceRepsonse);
    }
};


module.exports = _super;
