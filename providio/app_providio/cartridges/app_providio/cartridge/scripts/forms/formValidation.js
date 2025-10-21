'use strict';

var Resource = require('dw/web/Resource');
var Logger = dw.system.Logger.getLogger('formValidation');
var FormElementValidationResult = require('dw/web/FormElementValidationResult');
var countriesHelpers = require('*/cartridge/scripts/helpers/countriesHelpers');

/**
 * handles the post code validation per country
 * @param {dw.web.FormField} formField - the postCode field to validate
 * @returns {FormElementValidationResult}
 */
exports.validatePostalCode = function (formField) {
    try {
        var formGroup = formField.getParent();
        var countryCode = formGroup.country.value;

        if (formGroup && formGroup.country.valid && countryCode) {
            var countryObj = countriesHelpers.getCountryObject(countryCode);
            // if (hidePostalcode exit)
            if (countryObj && countryObj.zipCodeRegex != null) {
                var pattern = countryObj.zipCodeRegex;
                if (pattern && !new RegExp(pattern).test(formField.value)) {
                    return new FormElementValidationResult(false, Resource.msg('error.message.parse.zip', 'forms', null));
                }
            } else {
                var defaultRegex;
                if (countryObj && countryObj.id === ('US' || 'CA')) {
                    defaultRegex = '^(?:N\/A|(\d{5}-\d{4})|(\d{5})|([A-Z]\d[A-Z]\s\d[A-Z]\d))$';
                } else {
                    defaultRegex = '^(N\/A|\d{3,10})$';
                }
                if (!new RegExp(defaultRegex).test(formField.value)) {
                    return new FormElementValidationResult(false, Resource.msg('error.message.parse.zip', 'forms', null));
                }
            }
        }
    } catch (e) {
        Logger.error('Error while validating formField ' + formField.getHtmlName(), e);
    }

    return new FormElementValidationResult(true);
};

/**
 * handles the phone validation per country
 * @param {dw.web.FormField} formField - the phone field to validate
 * @returns {FormElementValidationResult}
 */
exports.validatePhone = function (formField) {
    try {
        var formGroup = formField.getParent();
        if (formGroup && formGroup.htmlName.includes('billing') && !formGroup.hasOwnProperty('country')) {
            formGroup = formGroup.parent ? formGroup.parent.addressFields : formGroup;
        }
        var countryCode = formGroup && formGroup.country ? formGroup.country.value : '';
        var countryObj = countriesHelpers.getCountryObject(countryCode);
        if (countryObj && countryObj.phoneRegex != null) {
            var pattern = countryObj.phoneRegex;
            if (pattern && !new RegExp(pattern).test(formField.value)) {
                return new FormElementValidationResult(false, Resource.msg('error.message.parse.phone', 'forms', null));
            }
        } else {
            var defaultRegex;
            if (countryObj && countryObj.id == 'US') {
                defaultRegex = '\\(\\d{3}\\)-\\d{3}-\\d{4}';
            } else {
                defaultRegex = '^\\d{6,10}$';
            }

            // Test the formatted value against the regex
            if (!new RegExp(defaultRegex).test(formField.value)) {
                return new FormElementValidationResult(false, Resource.msg('error.message.parse.phone', 'forms', null));
            }
        }
    } catch (e) {
        Logger.error('Error while validating formField ' + formField.getHtmlName(), e);
    }

    return new FormElementValidationResult(true);
};
