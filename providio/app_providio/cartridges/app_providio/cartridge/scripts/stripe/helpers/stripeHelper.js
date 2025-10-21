'use strict';

var base = module.superModule;

/**
 * Checks if countries are present in CO
.*
 * @return {array} - list of countries
 */
function getSupportedCountries() {
    const CustomObjectMgr = require('dw/object/CustomObjectMgr');
    var countriesObject = CustomObjectMgr.queryCustomObjects('Countries', 'custom.enable = true', null);
    var countryArray = [];

    while (countriesObject.hasNext()) {
        var countryObj = countriesObject.next();
        countryArray.push(countryObj.custom.ID);
    }

    return countryArray;
}

function getFirstApplicableShippingMethod(methods, filterPickupInStore) {
    var method;
    var iterator = methods.iterator();
    while (iterator.hasNext()) {
        method = iterator.next();
        if (!filterPickupInStore || !method.custom.storePickupEnabled) {
            break;
        }
    }

    return method;
}

function setShippingMethod(shipment, shippingMethodID) {
    var isShipmentSet = false;
    const ShippingMgr = require('dw/order/ShippingMgr');
    const collections = require('*/cartridge/scripts/util/collections');
    var defaultShippingMethod = ShippingMgr.getDefaultShippingMethod();
    var shipmentModel = ShippingMgr.getShipmentShippingModel(shipment);
    var applicableShippingMethods = shipmentModel.getApplicableShippingMethods();

    // loop through the shipping methods to get shipping method
    if (shippingMethodID) {
        var iterator = applicableShippingMethods.iterator();
        while (iterator.hasNext()) {
            var shippingMethod = iterator.next();
            if (shippingMethod.ID === shippingMethodID) {
                shipment.setShippingMethod(shippingMethod);
                isShipmentSet = true;
                break;
            }
        }
    }

    if (!isShipmentSet) {
        if (collections.find(applicableShippingMethods, function (sMethod) {
            return sMethod.ID === defaultShippingMethod.ID;
        })) {
            shipment.setShippingMethod(defaultShippingMethod);
        } else if (applicableShippingMethods.length > 0) {
            var firstMethod = getFirstApplicableShippingMethod(applicableShippingMethods, true);
            shipment.setShippingMethod(firstMethod);
        } else {
            shipment.setShippingMethod(null);
        }
    }

    return;
}

/**
 * Validate Billing Address
 * @param  {Object} paymentData - stripe payment data
 * @return {dw.util.ArrayList} missing billing address values
 */

function validateBillingAddress(paymentData) {
    var ArrayList = require('dw/util/ArrayList');
    var missingFields = new ArrayList();
    var paymentMethod = paymentData.walletName.toLowerCase();
    var billingAddress;
    // if billing addresses is not present for google pay then copying the shipping address
    if (paymentMethod == 'googlepay') {
        billingAddress = paymentData.paymentMethod.billing_details.address;
        if (!billingAddress.line1 || !billingAddress.city || !billingAddress.state || !billingAddress.postal_code || !billingAddress.country) {
            var Logger = require('dw/system/Logger').getLogger('Googlepay', 'GooglePay');
            Logger.info("Response from the Google pay sheet : " + JSON.stringify(billingAddress));

            var billingAddressObj = {};
            var shipingAddressObj = paymentData.shippingAddress;
            billingAddressObj.line1 = shipingAddressObj.addressLine[0] || '';
            billingAddressObj.line2 = shipingAddressObj.addressLine[1] || '';
            billingAddressObj.city = shipingAddressObj.city || '';
            billingAddressObj.state = shipingAddressObj.region || '';
            billingAddressObj.postal_code = shipingAddressObj.postalCode || '';
            billingAddressObj.country = shipingAddressObj.country || '';

            // copy billing address object to payment Data
            paymentData.paymentMethod.billing_details.address = billingAddressObj;
        }
    }

    billingAddress = paymentData.paymentMethod.billing_details.address;
    if (empty(billingAddress.line1)) {
        missingFields.add1('Address1');
    }
    if (empty(billingAddress.city)) {
        missingFields.add1('City');
    }
    if (paymentMethod != 'googlepay' && paymentMethod != 'applepay' && empty(billingAddress.state)) {
        missingFields.add1('State');
    }
    if (empty(billingAddress.postal_code)) {
        missingFields.add1('Zip Code');
    }
    if (empty(billingAddress.country)) {
        missingFields.add1('Country');
    }

    return missingFields.join(',');
}

//Deletes existing Address
function removeAddress(address) {
    if (address != null) {
        address.setFirstName(null);
        address.setLastName(null);
        address.setAddress1(null);
        address.setAddress2(null);
        address.setCity(null);
        address.setPhone(null);
        address.setStateCode(null);
        address.setPostalCode(null);
        address.setCountryCode('US');
    }

    return;
}

function updateAddressForm(addressFields, address) {
    addressFields.firstName.value = address.firstName;
    addressFields.lastName.value = address.lastName;
    addressFields.address1.value = address.address1;
    addressFields.address2.value = address.address2;
    addressFields.city.value = address.city;
    addressFields.states.stateCode.value = address.state;
    addressFields.postalCode.value = address.postalCode;
    addressFields.country.value = address.country;
    addressFields.phone.value = address.phone;

    return;
}

/**
 * Update Shipping Address
 * @param  {Object} paymentData - stripe payment data
 * @return {dw.util.ArrayList} missing billing address values
 */
function updateShippingAddress(currentBasket, paymentData) {
    var shipment = currentBasket.defaultShipment;
    var shippingAddress = shipment.shippingAddress;

    if (shippingAddress === null) {
        shippingAddress = shipment.createShippingAddress();
    } else {
        // remove existing address
        removeAddress(shippingAddress);
    }

    var rShippingAddress = paymentData.shippingAddress;
    var recipient = rShippingAddress.recipient;
    var firstName = '',
        lastName = '';

    if (recipient) {
        recipient = recipient.toString().trim().replace(/\s+/g, " ");
        firstName = recipient;
        var recipientSplit = recipient.split(' ');
        if (recipientSplit.length > 1) {
            firstName = recipientSplit[0];
            lastName = recipientSplit.splice(1, recipientSplit.length).join(' ');
        }
    }

    var address = {
        'firstName': firstName || '',
        'lastName': lastName || '',
        'address1': rShippingAddress.addressLine[0] || '',
        'address2': rShippingAddress.addressLine[1] || '',
        'city': rShippingAddress.city || '',
        'state': rShippingAddress.region || '',
        'postalCode': rShippingAddress.postalCode || '',
        'country': rShippingAddress.country || '',
        'phone': rShippingAddress.phone || paymentData.payerPhone
    };

    shippingAddress.setFirstName(address.firstName);
    shippingAddress.setLastName(address.lastName);
    shippingAddress.setAddress1(address.address1);
    shippingAddress.setAddress2(address.address2);
    shippingAddress.setCity(address.city);
    shippingAddress.setStateCode(address.state);
    shippingAddress.setPostalCode(address.postalCode);
    shippingAddress.setCountryCode(address.country);
    shippingAddress.setPhone(address.phone);

    //mark ship as soon as possible as false
    shippingAddress.custom.shipAsSoonAsPossible = false;

    updateAddressForm(session.forms.shipping.shippingAddress.addressFields, address);

    return;
}

/**
 * Update Billing Address
 * @param  {Object} paymentData - stripe payment data
 * @return {dw.util.ArrayList} missing billing address values
 */
function updateBillingAddress(currentBasket, paymentData) {
    var billingAddress = currentBasket.billingAddress;
    var payerName = paymentData.payerName;
    var paymentMethod = paymentData.paymentMethod;

    if (!billingAddress) {
        billingAddress = currentBasket.createBillingAddress();
    } else {
        // remove existing address
        removeAddress(billingAddress);
    }

    var rBillingDetails = paymentMethod.billing_details;
    var rBillingAddress = rBillingDetails.address;
    var firstName = '',
        lastName = '';

    if (payerName) {
        payerName = payerName.toString().trim().replace(/\s+/g, " ");
        firstName = payerName;
        var payerNameSplit = payerName.split(' ');
        if (payerNameSplit.length > 1) {
            firstName = payerNameSplit[0];
            lastName = payerNameSplit.splice(1, payerNameSplit.length).join(' ');
        }
    }

    var address = {
        'firstName': firstName || '',
        'lastName': lastName || '',
        'address1': rBillingAddress.line1 || '',
        'address2': rBillingAddress.line2 || '',
        'city': rBillingAddress.city || '',
        'state': rBillingAddress.state || '',
        'postalCode': rBillingAddress.postal_code || '',
        'country': rBillingAddress.country || '',
        'phone': paymentData.payerPhone || ''
    };

    billingAddress.setFirstName(address.firstName);
    billingAddress.setLastName(address.lastName);
    billingAddress.setAddress1(address.address1);
    billingAddress.setAddress2(address.address2);
    billingAddress.setCity(address.city);
    billingAddress.setStateCode(address.state);
    billingAddress.setPostalCode(address.postalCode);
    billingAddress.setCountryCode(address.country);
    billingAddress.setPhone(address.phone);

    updateAddressForm(session.forms.billing.addressFields, address);

    return;
}

/**
 * Update Billing Address
 * @param  {Object} paymentData - stripe payment data
 * @return {dw.util.ArrayList} missing billing address values
 */
function updateCardData(currentBasket, paymentData) {
    const PaymentInstrument = require('dw/order/PaymentInstrument');
    const cardType = require('*/cartridge/scripts/stripe/helpers/cardsHelper');
    const checkoutHelper = require('*/cartridge/scripts/stripe/helpers/checkoutHelper');

    var paymentMethod = paymentData.paymentMethod;

    const params = {
        sourceId: paymentMethod.id,
        cardNumber: '************' + paymentMethod.card.last4,
        cardHolder: paymentMethod.billing_details.name,
        cardType: cardType.getCardTypeByBrand(paymentMethod.card.brand),
        cardExpMonth: paymentMethod.card.exp_month,
        cardExpYear: paymentMethod.card.exp_year,
        saveCard: false,
        prUsed: true
    };

    // delete stripe order number from session
    delete session.privacy.stripeOrderNumber;

    // remove existing payment instruments
    checkoutHelper.createStripePaymentInstrument(currentBasket, PaymentInstrument.METHOD_CREDIT_CARD, params);

    return;
}

/**
 * Validate Stripe Shipping Address
 * @param  {dw.order.Basket} basket basket - Current users's basket
 * @param  validatedStripeShippingAddress
 * @returns {boolean} action type
 */
function validateStripeShippingAddress(basket) {
    var Site = require('dw/system/Site');
    var countriesHelpers = require('*/cartridge/scripts/helpers/countriesHelpers');
    var countries = countriesHelpers.getCountriesPreferences();
    var shipments = basket.shipments;
    var validatedStripeAddress = [];
    // AvaTax setting preference
    var settingsObject = JSON.parse(Site.getCurrent().getCustomPreferenceValue('ATSettings'));
    var avataxTaxCountries = ['us', 'usa', 'canada'];

    for (var i = 0; i < shipments.length; i++) {
        var shipment = shipments[i];
        if (countries && shipment && shipment.shippingAddress) {
            var shippingCountryCode = shipment.shippingAddress.countryCode.value;
            // If country other than US / Canada, do not validate addresses from AvaTax
            if (avataxTaxCountries.indexOf(shippingCountryCode.toString().toLowerCase()) !== -1 && settingsObject.addressValidation) {
                var address = {
                    firstName: shipment.shippingAddress.firstName,
                    lastName: shipment.shippingAddress.lastName,
                    address1: shipment.shippingAddress.address1,
                    address2: shipment.shippingAddress.address2,
                    city: shipment.shippingAddress.city,
                    stateCode: shipment.shippingAddress.stateCode,
                    postalCode: shipment.shippingAddress.postalCode,
                    countryCode: shipment.shippingAddress.countryCode.value,
                    phone: shipment.shippingAddress.phone
                };
                // AvaTax Address validation service call
                var validationResult = require('*/cartridge/scripts/avaTax').validateShippingAddress(address);
                if ((validationResult.error && validationResult.message === 'ERROR') || ((!empty(validationResult.messages) && validationResult.messages[0].severity === 'Error'))) {
                    var errorMessage = '';
                    if (validationResult.errorMessage) {
                        errorMessage = validationResult.errorMessage.error.message;
                    } else if (validationResult.messages) {
                        errorMessage = validationResult.messages[0].summary;
                    } else {
                        errorMessage = Resource.msg('avatax.address.generalerror', 'checkout', null);
                    }
                    validatedStripeAddress.push({
                        error: true,
                        errorMessgae: errorMessage
                    });
                    break;
                }
            }
            if (!empty(shippingCountryCode)) {
                countries.forEach(function (country) {
                    if (country.id.includes(shippingCountryCode)) {
                        var states = JSON.parse(country.states);
                        if (Object.keys(states).length > 1) {
                            Object.keys(states).forEach(function (key) {
                                if (shipment.shippingAddress.stateCode === key) {
                                    validatedStripeAddress.push({
                                        error: false,
                                        errorMessgae: ''
                                    });
                                }
                            });
                        } else {
                            validatedStripeAddress.push({
                                error: false,
                                errorMessgae: ''
                            });
                        }
                    }
                });
            }
        }
    }
    return validatedStripeAddress;
}

/**
 * Update Stripe Payment Data
 * @param  stripePaymentData
 * @returns {object} action types
 */
function updateStripeStateCode(stripePaymentData) {
    var countriesHelpers = require('*/cartridge/scripts/helpers/countriesHelpers');
    var countries = countriesHelpers.getCountriesPreferences();
    if (countries && stripePaymentData.shippingAddress) {
        var shippingCountryCode = stripePaymentData.shippingAddress.country;
        // If country other than US / Canada, do not validate addresses from AvaTax
        if (!empty(shippingCountryCode)) {
            countries.forEach(function (country) {
                if (country.id.includes(shippingCountryCode)) {
                    var states = JSON.parse(country.states);
                    if (Object.keys(states).length > 1) {
                        Object.keys(states).forEach(function (key) {
                            var stateCode = states[key];
                            if (stripePaymentData.shippingAddress.region === key || stripePaymentData.shippingAddress.region === stateCode) {
                                if (stripePaymentData.shippingAddress.region === stateCode) {
                                    stripePaymentData.shippingAddress.region = key;
                                }
                            }
                        });
                    }
                }
            });
        }
    }
    return stripePaymentData;
}

/**
 * return redirectURL if any missing fields from googlePay/applePay Or error message of avaTax
 * {string} result url with appended parameters
 */
function getRedirectURL(requestURL, queryString, errorObj) {
    const URLUtils = require('dw/web/URLUtils');
    var redirectURL = '';
    var requestURL = requestURL.split('?')[0];
    if (requestURL !== null && (requestURL.indexOf('Cart-Show') > -1 || requestURL.indexOf('cart') > -1)) {
        redirectURL = requestURL + queryString + encodeURIComponent(errorObj.toString());
    } else if (requestURL !== null && (requestURL.indexOf('Checkout-Begin') > -1 || requestURL.indexOf('checkout') > -1)) {
        redirectURL = URLUtils.url('Cart-Show').toString() + queryString + encodeURIComponent(errorObj.toString());
    } else {
        redirectURL = requestURL + queryString + encodeURIComponent(errorObj.toString());
    }

    return redirectURL;
}

/**
 * This is used to return default saved paymentInstruments if present else first paymentInstrument from user wallet
 * @param {Object} paymentInstruments - current customer's paymentInstruments
 * @param {Object} - defaultPaymentInstrument
 */
function getDefaultOrFirstWalletPaymentInstrument(walletPaymentInstruments) {
    var collections = require('*/cartridge/scripts/util/collections');
    var defaultPaymentInstrument = null;
    collections.forEach(walletPaymentInstruments, function (paymentInstrument) {
        if ('isDefault' in paymentInstrument.custom && paymentInstrument.custom.isDefault) {
            defaultPaymentInstrument = paymentInstrument;
            return;
        }
    });
    // return fisrtPaymentInstruments if default is not present
    if (!defaultPaymentInstrument) {
        defaultPaymentInstrument = walletPaymentInstruments[0];
    }
    return defaultPaymentInstrument;
}

module.exports = {
    getSupportedCountries: getSupportedCountries,
    setShippingMethod: setShippingMethod,
    validateBillingAddress: validateBillingAddress,
    updateShippingAddress: updateShippingAddress,
    updateBillingAddress: updateBillingAddress,
    updateCardData: updateCardData,
    removeAddress: removeAddress,
    validateStripeShippingAddress: validateStripeShippingAddress,
    updateStripeStateCode: updateStripeStateCode,
    getRedirectURL: getRedirectURL,
    getDefaultOrFirstWalletPaymentInstrument: getDefaultOrFirstWalletPaymentInstrument
};

Object.keys(base).forEach(function (prop) {
    // eslint-disable-next-line no-prototype-builtins
    if (!module.exports.hasOwnProperty(prop)) {
        module.exports[prop] = base[prop];
    }
});
