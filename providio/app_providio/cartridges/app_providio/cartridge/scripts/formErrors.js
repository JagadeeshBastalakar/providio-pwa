'use strict';

var base = module.superModule;

/**
 * get form errors and add them to an object
 * @param {Object} form - the target product line item
 * @returns {Object} - an object that contain the error in the form
 */
function getFormErrors(form) {
    var Site = require('dw/system/Site');

    if (form === null) {
        return {};
    }

    if ('postalCode' in form && form.postalCode && 'country' in form && form.country) {
        var country = form.country.value;
        var postalCodeExcludedCountries = Site.getCurrent().getCustomPreferenceValue('postalCodeHideCountries');
        var countryMatch = postalCodeExcludedCountries.includes(country, 0);
        if (country && !countryMatch) {
            var Resource = require('dw/web/Resource');
            var countriesHelpers = require('*/cartridge/scripts/helpers/countriesHelpers');
            // validate postal code
            var postalField = form.postalCode;
            var zipCodePattern = countriesHelpers.getZipCodePattern(country);
            if (zipCodePattern === null || zipCodePattern === '') {
                zipCodePattern = '^(?=.*[A-Za-z0-9])[A-Za-z0-9 -]{0,10}[A-Za-z0-9]$';
            }
            if (zipCodePattern && !new RegExp(zipCodePattern).test(postalField.value)) {
                postalField.valid = false;
                postalField.error = Resource.msg('error.message.parse.zip', 'forms', null);
            }
        }
    }
    return base.getFormErrors(form);
}

/**
 * get form errors and add them to an object
 * @param {Object} form - the target product line item
 * @param {Object} selectedCountry - the selected Country
 * @returns {Object} - an object that contain the error in the form
 */
function validatePhoneNumber(form, selectedCountry) {
    var country = selectedCountry;
    if (country) {
        var Resource = require('dw/web/Resource');
        var countriesHelpers = require('*/cartridge/scripts/helpers/countriesHelpers');
        // validate postal code
        var phoneField = form.phone;
        var phonePattern = countriesHelpers.getPhonePattern(country);
        if (phoneField.value && phonePattern && !new RegExp(phonePattern).test(phoneField.value)) {
            phoneField.valid = false;
            phoneField.error = Resource.msg('error.message.parse.phone', 'forms', null);
        }
    }
    return getFormErrors(form);
}

module.exports = {
    getFormErrors: getFormErrors,
    validatePhoneNumber: validatePhoneNumber
};

Object.keys(base).forEach(function (prop) {
    // eslint-disable-next-line no-prototype-builtins
    if (!module.exports.hasOwnProperty(prop)) {
        module.exports[prop] = base[prop];
    }
});
