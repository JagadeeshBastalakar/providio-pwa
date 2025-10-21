'use strict';

var base = module.superModule;
var server = require('server');

/**
 * Stores a new address for a given customer
 * @param {Object} address - New address to be saved
 * @param {Object} customer - Current customer
 * @param {string} addressId - Id of a new address to be created
 * @returns {void}
 */
function saveAddress(address, customer, addressId) {
    var form = server.forms.getForm('shipping');
    var addAddressToMyAccount = form && form.shippingAddress && form.shippingAddress.addressFields && form.shippingAddress.addressFields.addAddressToMyAccount  && form.shippingAddress.addressFields.addAddressToMyAccount.value || false;
    if (addAddressToMyAccount) {
        var Transaction = require('dw/system/Transaction');
        var addressBook = customer.raw.getProfile().getAddressBook();
        var newAddress = null;
        Transaction.wrap(function () {
            newAddress = addressBook.createAddress(addressId);
            base.updateAddressFields(newAddress, address);
        });
        var config = {address: newAddress};
        if (require('dw/system/HookMgr').hasHook('app.customer.address')) {
            require('dw/system/HookMgr').callHook(
                'app.customer.address',
                'setAddress',
                config
            );
        }
    }
}

/**
 * Generate address name based on the full address object
 * @param {dw.order.OrderAddress} address - Object that contains shipping address
 * Convert address using copyShippingAddress in base addressHelpers.js
 * @returns {string} - String with the generated address name
 */
function generateAddressName(address) {
    var Resource = require('dw/web/Resource');
    var addressBook = customer.getAddressBook();
    var addresses = addressBook && addressBook.addresses;
    return Resource.msgf('address.title', 'address', '', (addresses && addresses.length + 1) || 1);
}

/**
 * Verify if the address already exists as a stored user address
 * @param {dw.order.OrderAddress} address - Object that contains shipping address
 * @param {Object[]} storedAddresses - List of stored user addresses
 * @returns {boolean} - Boolean indicating if the address already exists
 */
function checkIfAddressStored(address, storedAddresses) {
    var isExist = false;
    for (var i = 0, l = storedAddresses.length; i < l; i++) {
        if (storedAddresses[i].address1 === address.address1
            && storedAddresses[i].postalCode === address.postalCode
            && storedAddresses[i].firstName === address.firstName
            && storedAddresses[i].lastName === address.lastName
            && storedAddresses[i].city === address.city
            && storedAddresses[i].phone === address.phone
            && storedAddresses[i].stateCode === address.states.stateCode
            && storedAddresses[i].countryCode.value === address.country.value) {
            isExist = true;
            break;
        }
    }
    return isExist;
}

/**
 * Copy information from address object and save it in the system
 * @param {dw.customer.CustomerAddress} newAddress - newAddress to save information into
 * @param {*} address - Address to copy from
 */
function updateAddressFields(newAddress, address) {
    newAddress.setAddress1(address.address1 || '');
    newAddress.setAddress2(address.address2 || '');
    newAddress.setCity(address.city || '');
    newAddress.setFirstName(address.firstName || '');
    newAddress.setLastName(address.lastName || '');
    newAddress.setPostalCode(address.postalCode || '');

    if (address.states && address.states.stateCode) {
        newAddress.setStateCode(address.states.stateCode);
    }

    if (address.country) {
        newAddress.setCountryCode(address.country);
    }
    var countries = dw.system.Site.getCurrent().getCustomPreferenceValue('countriesGroup');
    if (countries.indexOf(address.country.toString().toUpperCase()) == -1 && address.phone) {
        var countryPhoneNumCode;
        if (address.countryPhoneNumCode && address.countryPhoneNumCode != '') {
            countryPhoneNumCode = address.countryPhoneNumCode;
            countryPhoneNumCode = countryPhoneNumCode.toString().includes('+') ? countryPhoneNumCode : '+' + countryPhoneNumCode;
        } else {
            countryPhoneNumCode = '+';
        }
        var completePhoneNumber = countryPhoneNumCode + ' ' + address.phone;
        newAddress.setPhone(completePhoneNumber || '');
    } else {
        newAddress.setPhone(address.phone || '');
    }

    newAddress.setJobTitle(address.jobTitle || '');
    newAddress.setPostBox(address.postBox || '');
    newAddress.setSalutation(address.salutation || '');
    newAddress.setSecondName(address.secondName || '');
    newAddress.setCompanyName(address.companyName || '');
    newAddress.setSuffix(address.suffix || '');
    newAddress.setSuite(address.suite || '');
    newAddress.setTitle(address.title || '');
}

module.exports = {
    saveAddress: saveAddress,
    generateAddressName: generateAddressName,
    checkIfAddressStored: checkIfAddressStored,
    updateAddressFields: updateAddressFields
};

Object.keys(base).forEach(function (prop) {
    // eslint-disable-next-line no-prototype-builtins
    if (!module.exports.hasOwnProperty(prop)) {
        module.exports[prop] = base[prop];
    }
});
