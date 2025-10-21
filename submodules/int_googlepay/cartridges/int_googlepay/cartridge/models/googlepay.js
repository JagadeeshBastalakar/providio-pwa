'use strict';

var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');

function getObjectValues(obj) {
    var valueArray = [];
    if (obj) {
        Object.keys(obj).forEach(function (key) {
            valueArray.push(obj[key]);
        });
    }
    return valueArray;
}

/**
 * Provide Google Pay API with shipping address parameters when using dynamic buy flow.
 *
 * @see {@link https://developers.google.com/pay/api/web/reference/request-objects#ShippingAddressParameters|ShippingAddressParameters}
 * @returns {object} shipping address details, suitable for use as shippingAddressParameters property of PaymentDataRequest
 */
function getGoogleShippingAddressParameters() {
    return {
        allowedCountryCodes: getObjectValues(corePreferences.getPreference('allowedCountryCodes') || ''),
        phoneNumberRequired: true
    };
}

/**
 * Identify your gateway and your site's gateway merchant identifier
 *
 * The Google Pay API response will return an encrypted payment method capable
 * of being charged by a supported gateway after payer authorization
 *
 * @todo check with your gateway on the parameters to pass
 * @see {@link https://developers.google.com/pay/api/web/reference/request-objects#gateway|PaymentMethodTokenizationSpecification}
 */
const tokenizationSpecification = {
    type: 'PAYMENT_GATEWAY',
    parameters: {
        'gateway': 'adyen',
        'gatewayMerchantId': corePreferences.getPreference('Adyen_GooglePayMerchantID') || ''
    }
}; // get data from controller.

/**
 * Card networks ["AMEX", "DISCOVER", "JCB", "MASTERCARD", "VISA"] supported by your site and your gateway
 *
 * @see {@link https://developers.google.com/pay/api/web/reference/request-objects#CardParameters|CardParameters}
 * @todo confirm card networks supported by your site and gateway
 */
const allowedCardNetworks = getObjectValues(corePreferences.getPreference('googlepay_allowedCardNetworks') || '');

/**
 * Card authentication methods supported by your site and your gateway
 *
 * @see {@link https://developers.google.com/pay/api/web/reference/request-objects#CardParameters|CardParameters}
 * @todo confirm your processor supports Android device tokens for your
 * supported card networks
 */
const allowedCardAuthMethods = ["PAN_ONLY", "CRYPTOGRAM_3DS"];

/**
 * Describe your site's support for the CARD payment method and its required
 * fields
 *
 * @see {@link https://developers.google.com/pay/api/web/reference/request-objects#CardParameters|CardParameters}
 */
const baseCardPaymentMethod = {
    type: 'CARD',
    parameters: {
        allowedAuthMethods: allowedCardAuthMethods,
        allowedCardNetworks: allowedCardNetworks,
        assuranceDetailsRequired: true
    }
};

/**
 * Describe your site's support for the CARD payment method including optional
 * fields
 *
 * @see {@link https://developers.google.com/pay/api/web/reference/request-objects#CardParameters|CardParameters}
 */
const cardPaymentMethod = Object.assign(
    {},
    baseCardPaymentMethod,
    {
        tokenizationSpecification: tokenizationSpecification
    }
);

/**
 * Define the version of the Google Pay API referenced when creating your
 * configuration
 *
 * @see {@link https://developers.google.com/pay/api/web/reference/request-objects#PaymentDataRequest|apiVersion in PaymentDataRequest}
 */
const baseRequest = {
    apiVersion: 2,
    apiVersionMinor: 0
};

/**
 * Configure support for the Google Pay API
 *
 * @see {@link https://developers.google.com/pay/api/web/reference/request-objects#PaymentDataRequest|PaymentDataRequest}
 * @returns {object} PaymentDataRequest fields
 */
function getGooglePaymentDataRequest(basket) {
    var gpayHelpers = require('*/cartridge/scripts/helpers/gpayHelpers');
    const paymentDataRequest = Object.assign({}, baseRequest);
    paymentDataRequest.allowedPaymentMethods = [cardPaymentMethod];
    paymentDataRequest.transactionInfo = gpayHelpers.getGoogleTransactionInfo(basket);  // get data from controller.
    paymentDataRequest.merchantInfo = {
        // @todo a merchant ID is available for a production environment after approval by Google
        // See {@link https://developers.google.com/pay/api/web/guides/test-and-deploy/integration-checklist|Integration checklist}
        merchantId: corePreferences.getPreference('Adyen_googlepay_merchantID') || '',
        merchantName: corePreferences.getPreference('Adyen_googlepay_merchantName') || ''
    };

    paymentDataRequest.callbackIntents = ["SHIPPING_ADDRESS", "SHIPPING_OPTION", "PAYMENT_AUTHORIZATION"];
    paymentDataRequest.shippingAddressRequired = true;
    paymentDataRequest.shippingAddressParameters = getGoogleShippingAddressParameters();
    paymentDataRequest.shippingOptionRequired = true;
    paymentDataRequest.emailRequired = true;

    return paymentDataRequest;
}

/**
 * This function returns the customer's Address configured in the GPay payment sheet/ console.
 */
function getpreferredAddress(gpayPaymentResponse) {
    var name = gpayPaymentResponse['paymentData[shippingAddress][name]'];
    var firstName = name.substring(0, name.indexOf(" "));
    var lastName = name.substring(name.indexOf(" ") + 1);
    var email = gpayPaymentResponse['paymentData[email]'];
    var address1 = gpayPaymentResponse['paymentData[shippingAddress][address1]'] || '';
    var address2 = gpayPaymentResponse['paymentData[shippingAddress][address2]'] || '';
    var address3 = gpayPaymentResponse['paymentData[shippingAddress][address3]'] || '';
    var city = gpayPaymentResponse['paymentData[shippingAddress][locality]'];
    var postalCode = gpayPaymentResponse['paymentData[shippingAddress][postalCode]'] || '';
    var stateCode = gpayPaymentResponse['paymentData[shippingAddress][administrativeArea]'] || '';
    var countryCode = gpayPaymentResponse['paymentData[shippingAddress][countryCode]'] || '';
    var phone = gpayPaymentResponse['paymentData[shippingAddress][phoneNumber]'] || '';
    var preferredAddress = {
        firstName: firstName,
        lastName: lastName,
        address1: address1,
        address2: address2 + address3,
        city: city,
        postalCode: postalCode,
        stateCode: stateCode,
        countryCode: { value: countryCode },
        phone: phone,
        email: email
    }
    return preferredAddress;
}

module.exports = {
    getpreferredAddress: getpreferredAddress,
    getGooglePaymentDataRequest: getGooglePaymentDataRequest
}