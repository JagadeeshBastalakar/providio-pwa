'use strict';

/**
 * TODO:
 *
 * This is the only place where overriding code is allowed.
 * Any custom logic or code related to checkout should be written in customCheckout.js.
 *
 */

var base = require('base/checkout/customer');

var formHelpers = require('./formErrors');
var scrollAnimate = require('base/components/scrollAnimate');
var createErrorNotification = require('base/components/errorNotification');
var GUEST_FORM = '#guest-customer';
var REGISTERED_FORM = '#registered-customer';
var ERROR_SECTION = '.customer-error';

/**
 * This function extended to handle the checkout flow normally whenever user came back to customer stage and clicks on next stage button after fully reedemed total order amount using GC
 * Handle response from the server for valid or invalid form fields.
 * @param {Object} defer - the deferred object which will resolve on success or reject.
 * @param {Object} data - the response data with the invalid form fields or
 *  valid model data.
 */
base.methods.customerFormResponse = function (defer, data) {
    var parentForm = base.methods.isGuestFormActive() ? GUEST_FORM : REGISTERED_FORM;
    var formSelector = '.customer-section ' + parentForm;

    // highlight fields with errors
    if (data.error) {
        if (data.fieldErrors.length) {
            data.fieldErrors.forEach(function (error) {
                if (Object.keys(error).length) {
                    formHelpers.loadFormErrors(formSelector, error);
                }
            });
        }

        if (data.customerErrorMessage) {
            createErrorNotification(ERROR_SECTION, data.customerErrorMessage);
        }

        if (data.fieldErrors.length || data.customerErrorMessage || (data.serverErrors && data.serverErrors.length)) {
            defer.reject(data);
        }

        if (data.cartError) {
            window.location.href = data.redirectUrl;
            defer.reject();
        }
    } else if (window.resources.preferences.isGiftCertEnabled && data.orderIsPaid) {
        $('body').trigger('checkout:updateCheckoutViewGC', {
            order: data.order,
            customer: data.customer,
            csrfToken: data.csrfToken
        });
        scrollAnimate($('.shipping-form'));
        defer.resolve(data);
    } else {
        // Populate the Address Summary

        $('body').trigger('checkout:updateCheckoutView', {
            order: data.order,
            customer: data.customer,
            csrfToken: data.csrfToken,
            storePickupID: data.storePickupID
        });
        scrollAnimate($('.shipping-form'));
        defer.resolve(data);
    }
};

module.exports = base;
