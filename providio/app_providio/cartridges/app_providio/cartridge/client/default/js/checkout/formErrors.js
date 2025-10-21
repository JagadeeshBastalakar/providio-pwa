'use strict';

var base = require('base/checkout/formErrors');
var scrollAnimate = require('base/components/scrollAnimate');

/**
 * Display error messages and highlight form fields with errors.
 * @param {string} parentSelector - the form which contains the fields
 * @param {Object} fieldErrors - the fields with errors
 */
base.loadFormErrors = function (parentSelector, fieldErrors) {// eslint-disable-line
    // Display error messages and highlight form fields with errors.
    $.each(fieldErrors, function (attr) {
        var errorMessage = attr.endsWith('_stateCode') || attr.endsWith('_postalCode') ? $('*[name=' + attr + ']', parentSelector).attr('data-missing-error') : fieldErrors[attr];
        $('*[name=' + attr + ']', parentSelector)
            .addClass('is-invalid ')
            .siblings('.invalid-feedback')
            .html(errorMessage);
    });
    // Animate to top of form that has errors
    scrollAnimate($(parentSelector));
};

/**
 * Clear the form errors.
 * @param {string} parentSelector - the parent form selector.
 */
base.clearPreviousErrors = function (parentSelector) {
    $(parentSelector).find('.form-control.is-invalid').removeClass('is-invalid');
    if ($('.error-message .braintree-error').length == 0) {
        $('.error-message').hide();
    }
};


module.exports = base;
