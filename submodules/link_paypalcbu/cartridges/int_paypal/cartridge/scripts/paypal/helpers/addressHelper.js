'use strict';

const Transaction = require('dw/system/Transaction');

var addressHelper = {};

/**
 * Returns Object with first, second, last names from a simple string person name
 *
 * @param {string} name Person Name
 * @returns {Object} person name Object
 */
addressHelper.createPersonNameObject = function (name) {
    var nameNoLongSpaces = name.trim().replace(/\s+/g, ' ').split(' ');
    if (nameNoLongSpaces.length === 1) {
        return {
            firstName: name,
            secondName: null,
            lastName: null
        };
    }
    var firstName = nameNoLongSpaces.shift();
    var lastName = nameNoLongSpaces.pop();
    var secondName = nameNoLongSpaces.join(' ');
    return {
        firstName: firstName,
        secondName: secondName.length ? secondName : null,
        lastName: lastName
    };
};


/**
 * Update Billing Address for order with order id
 * @param  {dw.order.Basket} basket - Current users's basket
 * @param  {Object} billingAddress user's billing address
 */
addressHelper.updateOrderBillingAddress = function (basket, billingAddress) {
    var {
        name,
        address,
        phone,
        email_address
    } = billingAddress;

    Transaction.wrap(function () {
        var billing = basket.getBillingAddress() || basket.createBillingAddress();
        billing.setFirstName(name.given_name || '');
        billing.setLastName(name.surname || '');
        billing.setCountryCode(address.country_code);
        billing.setCity(address.admin_area_2 || '');
        billing.setAddress1(address.address_line_1 || '');
        billing.setAddress2(address.address_line_2 || '');
        billing.setPostalCode(address.postal_code || '');
        billing.setStateCode(address.admin_area_1 || '');
        //Handled if the phone number is not coming in the response
        if (empty(billing.phone) && phone && phone.phone_number && phone.phone_number.national_number) {
            billing.setPhone(phone.phone_number.national_number || '');
        } else {
            billing.setPhone('');
        }
        if (empty(basket.customerEmail)) {
            basket.setCustomerEmail(basket.customer.authenticated ?
                basket.customer.profile.email : email_address);
        }
    });
};



/**
 * Update billing address to Shipping Address when preference updateShippingAddressForGc is enabled and only Gc in the basket
 * @param  {dw.order.Basket} basket basket - Current users's basket
 * @param  {Object} shippingInfo - user's shipping address
 */
addressHelper.updateShippingAddressForGC = function (basket, shippingInfo) {
    var {
        name,
        address,
        phone,
        email_address
    } = shippingInfo;
    Transaction.wrap(function () {
        var shipping = basket.getDefaultShipment().getShippingAddress() || basket.getDefaultShipment().createShippingAddress();
        shipping.setFirstName(name.given_name || '');
        shipping.setLastName(name.surname || '');
        shipping.setCountryCode(address.country_code);
        shipping.setCity(address.admin_area_2 || '');
        shipping.setAddress1(address.address_line_1 || '');
        shipping.setAddress2(address.address_line_2 || '');
        shipping.setPostalCode(address.postal_code || '');
        shipping.setStateCode(address.admin_area_1 || '');
        //Handled if the phone number is not coming in the response
        if (empty(shipping.phone) && phone && phone.phone_number && phone.phone_number.national_number) {
            shipping.setPhone(phone.phone_number.national_number || '');
        } else {
            shipping.setPhone('');
        }
        if (empty(basket.customerEmail)) {
            basket.setCustomerEmail(basket.customer.authenticated ?
                basket.customer.profile.email : email_address);
        }
    });
};

/**
 * Update Shipping Address for order with order id
 * @param  {dw.order.Basket} basket basket - Current users's basket
 * @param  {Object} shippingInfo - user's shipping address
 */
addressHelper.updateOrderShippingAddress = function (basket, shippingInfo) {
    var shipping;
    var fullShippingName = shippingInfo.shipping.name.full_name;
    var fullName = addressHelper.createPersonNameObject(fullShippingName);
    var shippingAddress = shippingInfo.shipping.address;

    Transaction.wrap(function () {
        shipping = basket.getDefaultShipment().getShippingAddress() || basket.getDefaultShipment().createShippingAddress();
        shipping.setCountryCode(shippingAddress.country_code);
        shipping.setCity(shippingAddress.admin_area_2 || '');
        shipping.setAddress1(shippingAddress.address_line_1 || '');
        shipping.setAddress2(shippingAddress.address_line_2 || '');
        shipping.setPostalCode(shippingAddress.postal_code || '');
        shipping.setStateCode(shippingAddress.admin_area_1 || '');
        //Handled if the phone number is not coming in the response
        if (shippingInfo && shippingInfo.phone && shippingInfo.phone.phone_number && shippingInfo.phone.phone_number.national_number) {
            shipping.setPhone(shippingInfo.phone.phone_number.national_number || '');
        } else {
            shipping.setPhone('');
        }

        if (!empty(fullName.firstName)) {
            shipping.setFirstName(fullName.firstName || '');
        }
        if (!empty(fullName.secondName)) {
            shipping.setSecondName(fullName.secondName || '');
        }
        if (!empty(fullName.lastName)) {
            shipping.setLastName(fullName.lastName || '');
        }
    });
};

/**
 * Creates shipping address
 * @param {Object} shippingAddress - user's shipping address
 * @returns {Object} with created shipping address
 */
addressHelper.createShippingAddress = function (shippingAddress) {
    return {
        name: {
            full_name: shippingAddress.fullName
        },
        address: {
            address_line_1: shippingAddress.address1,
            address_line_2: shippingAddress.address2,
            admin_area_1: shippingAddress.stateCode,
            admin_area_2: shippingAddress.city,
            postal_code: shippingAddress.postalCode,
            country_code: shippingAddress.countryCode.value.toUpperCase()
        }
    };
};

/**
 * Creating Billing Agreement shipping_address
 * To create a billing agreement token, customer shipping_address needed
 * @param {string} shippingAddress - current customer shipping address
 * @returns {Object} object - BA filled shipping address
 */
addressHelper.getBAShippingAddress = function (shippingAddress) {
    return {
        line1: shippingAddress.getAddress1(),
        city: shippingAddress.getCity(),
        state: shippingAddress.getStateCode(),
        postal_code: shippingAddress.getPostalCode(),
        country_code: shippingAddress.getCountryCode().getValue(),
        recipient_name: shippingAddress.getFullName()
    };
};

/**
 * Update Billing Address for order with BA id
 * @param  {dw.order.Basket} basket - Current users's basket
 * @param  {Object} billingAddress user's billing address
 */
addressHelper.updateBABillingAddress = function (basket, billingAddress) {
    var {
        first_name,
        last_name,
        billing_address,
        phone,
        email
    } = billingAddress;

    Transaction.wrap(function () {
        var billing = basket.getBillingAddress() || basket.createBillingAddress();
        billing.setFirstName(first_name || '');
        billing.setLastName(last_name || '');
        billing.setCountryCode(billing_address.country_code);
        billing.setCity(billing_address.city || '');
        billing.setAddress1(billing_address.line1 || '');
        billing.setAddress2(billing_address.line2 || '');
        billing.setPostalCode(billing_address.postal_code || '');
        billing.setStateCode(billing_address.state || '');
        if (empty(billing.phone)) {
            billing.setPhone(phone || '');
        }
        if (empty(basket.customerEmail)) {
            basket.setCustomerEmail(basket.customer.authenticated ?
                basket.customer.profile.email : email);
        }
    });
};

/**
 * Update Shipping Address for order with BA id
 * @param  {dw.order.Basket} basket basket - Current users's basket
 * @param  {Object} shippingAddress - user's shipping address
 * @param  {Object} billingAddress user's billing address
 */
addressHelper.updateBAShippingAddress = function (basket, shippingAddress) {
    // phone taken from billing address in handle hook
    var {
        country_code,
        city,
        line1,
        line2,
        postal_code,
        state,
        recipient_name,
        phone
    } = shippingAddress;
    var fullName = addressHelper.createPersonNameObject(recipient_name);

    Transaction.wrap(function () {
        var shipping = basket.getDefaultShipment().getShippingAddress() || basket.getDefaultShipment().createShippingAddress();
        shipping.setCountryCode(country_code);
        shipping.setCity(city || '');
        shipping.setAddress1(line1 || '');
        shipping.setAddress2(line2 || '');
        shipping.setPostalCode(postal_code || '');
        shipping.setStateCode(state || '');
        shipping.setPhone(phone || '');

        if (!empty(fullName.firstName)) {
            shipping.setFirstName(fullName.firstName || '');
        }
        if (!empty(fullName.secondName)) {
            shipping.setSecondName(fullName.secondName || '');
        }
        if (!empty(fullName.lastName)) {
            shipping.setLastName(fullName.lastName || '');
        }
    });
};

/**
 * Validate Paypal Shipping Address
 * @param  {dw.order.Basket} basket basket - Current users's basket
 * @param  validatedPaypalAddress
 * @returns {boolean} action type
 */
addressHelper.validatePaypalShippingAddress = function (basket) {
    var Site = require('dw/system/Site');
    var countriesHelpers = require('*/cartridge/scripts/helpers/countriesHelpers');
    var countries = countriesHelpers.getCountriesPreferences();
    var shipments = basket.shipments;
    var validatedPaypalAddress = false;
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
                if (validationResult.error && validationResult.message === 'ERROR') {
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
                                    validatedPaypalAddress = true;
                                }
                            });
                        } else {
                            validatedPaypalAddress = true;
                        }
                    }
                });
            }
        }
    }
    return validatedPaypalAddress;
};

module.exports = addressHelper;
