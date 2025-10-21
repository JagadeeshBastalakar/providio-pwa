'use strict';

var customerHelpers = require('./customer');
var addressHelpers = require('./address');
var shippingHelpers = require('./shipping');
var billingHelpers = require('./billing');
var summaryHelpers = require('./summary');
var formHelpers = require('./formErrors');
var scrollAnimate = require('base/components/scrollAnimate');
var onloadDefaultCountry = true;
var countriesandregions = require('./countriesandregions');

function updateBillingState(data) {
    countriesandregions.initCountriesAndRegions();
    var form = $('form[name=dwfrm_billing]');
    var selectedOption = $('#billingAddressSelector').find('option:selected');
    var attrs = selectedOption.data();
    var element;
    Object.keys(attrs).forEach(function (attr) {
        element = attr === 'countryCode' ? 'country' : attr;
        if (attr == 'countryCode') {
            if (attrs[attr] == '') {
                var defaultCountry = window.Countries.defaultCountry;
                $('[name$=' + element + ']', form).val(defaultCountry);
            } else {
                $('[name$=' + element + ']', form).val(attrs[attr]);
            }
            $('[name$=' + element + ']', form).trigger('change');
        }
        if (attr == 'stateCode') {
            var stateCode = attrs[attr];
            if (stateCode.trim() == '' && selectedOption.val() != 'manual-entry') {
                if (data && data.address && data.address.stateCode && data.address.stateCode != '') {
                    stateCode = data.address.stateCode;
                }
                selectedOption.attr(attr, stateCode);
            }

            if (stateCode.trim() == '' && selectedOption.val() == 'manual-entry') {
                //updating space to select province option
                $('[name$=' + element + ']', form).val(' ');
            } else {
                $('[name$=' + element + ']', form).val(stateCode);
            }
            return;
        }
    });
}

var shippingStateInterval;
function shippingStateIntervalFun() {
    var shippingStateEle = $('.shippingState').val();
    var shippingStateVal = $('.shippingState').attr('value');
    if (window.resources.preferences.noAddressSuggestion && shippingStateVal != '' && shippingStateVal != null && shippingStateEle == ' ' && $('.shippingState option').length > 2) {
        // Updating the empty state feild with selected addres state value
        $('.shippingState').change().val(shippingStateVal);
        clearInterval(shippingStateInterval);
    }
}

if (window.resources.preferences.paymentProvider == 'adyen') {
    var adyenCheckout = require('link_adyen/adyenCheckout');
    //var adyenBilling = require('link_adyen/checkout/billing');
}


/**
 * Create the jQuery Checkout Plugin.
 *
 * This jQuery plugin will be registered on the dom element in checkout.isml with the
 * id of "checkout-main".
 *
 * The checkout plugin will handle the different state the user interface is in as the user
 * progresses through the varying forms such as shipping and payment.
 *
 * Billing info and payment info are used a bit synonymously in this code.
 *
 */
(function ($) {
    $.fn.checkout = function () { // eslint-disable-line
        var plugin = this;

        //
        // Collect form data from user input
        //
        var formData = {
            // Customer Data
            customer: {},

            // Shipping Address
            shipping: {},

            // Billing Address
            billing: {},

            // Payment
            payment: {},

            // Gift Codes
            giftCode: {}
        };

        //
        // The different states/stages of checkout
        //
        var checkoutStages = [
            'customer',
            'shipping',
            'payment',
            'placeOrder',
            'submitted'
        ];

        /**
         * Updates the URL to determine stage
         * @param {number} currentStage - The current stage the user is currently on in the checkout
         */
        function updateUrl(currentStage) {
            history.pushState(
                checkoutStages[currentStage],
                document.title,
                location.pathname
                + '?stage='
                + checkoutStages[currentStage]
                + '#'
                + checkoutStages[currentStage]
            );

            // ---- Start Affirm code section -----
            if (window.resources.preferences.bnplProvider == 'affirm') {
                if (checkoutStages[currentStage] == 'payment') {
                    if ($('#affirm-config').data('affirmenabled')) {
                        $('.affirm-payment-tab').trigger('click');
                        if ($('#affirm-inline-container').length > 0) {
                            var inlineCheckoutObject = $('#vcn-data').data('vcndata');
                            affirm.ui.ready(function () {
                                affirm.checkout(inlineCheckoutObject);
                                affirm.checkout.inline({
                                    merchant: {
                                        inline_container: "affirm-inline-container"
                                    }
                                });
                            });
                        }
                    }
                } else if (checkoutStages[currentStage] == 'placeOrder') {
                    if ($('.payment-information').attr('data-payment-method-id') == 'Affirm') {
                        var url = $('#affirm-config').data('affirupdateurl');
                        $.spinner().start();
                        $.ajax({
                            url: url,
                            method: 'GET',
                            success: function (data) {
                                $('#vcn-data').data('vcndata', JSON.parse(data.vcndata));
                                $.spinner().stop();
                            }
                        });
                    }
                }
            }
            // ---- End Affirm code section -----
        }

        //
        // Local member methods of the Checkout plugin
        //
        var members = {

            // initialize the currentStage variable for the first time
            currentStage: 0,

            /**
             * Set or update the checkout stage (AKA the shipping, billing, payment, etc... steps)
             * @returns {Object} a promise
             */
            updateStage: function () {
                var stage = checkoutStages[members.currentStage];
                var defer = $.Deferred(); // eslint-disable-line

                if (stage === 'customer') {
                    //
                    // Clear Previous Errors
                    //
                    customerHelpers.methods.clearErrors();
                    //
                    // Submit the Customer Form
                    //
                    var customerFormSelector = customerHelpers.methods.isGuestFormActive() ? customerHelpers.vars.GUEST_FORM : customerHelpers.vars.REGISTERED_FORM;
                    var customerForm = $(customerFormSelector);

                    $.ajax({
                        url: customerForm.attr('action'),
                        type: 'post',
                        data: customerForm.serialize(),
                        success: function (data) {
                            if ('customerLoginResult' in data && data.customerLoginResult && data.customerLoginResult.status == 'AUTH_OK') {
                                $('body').trigger('ga:event', {
                                    callback: 'login'
                                });
                            }
                            if (data.redirectUrl) {
                                window.location.href = data.redirectUrl;
                            } else {
                                customerHelpers.methods.customerFormResponse(defer, data);
                                //removing disabled if it has form errors
                                if ($('#email-guest').hasClass('is-invalid')) {
                                    $('.submit-customer').prop('disabled', false);
                                }
                                // Enabling login button on finish of ajax call, ref. LN: 599
                                $('.submit-customer-login').prop('disabled', false);
                            }
                        },
                        error: function (err) {
                            if (err.responseJSON && err.responseJSON.redirectUrl) {
                                window.location.href = err.responseJSON.redirectUrl;
                            }
                            // Enabling login button on finish of ajax call, ref. LN: 599
                            $('.submit-customer-login').prop('disabled', false);
                            // Server error submitting form
                            defer.reject(err.responseJSON);
                        }
                    });
                    return defer;
                } else if (stage === 'shipping') {
                    //
                    // Clear Previous Errors
                    //
                    formHelpers.clearPreviousErrors('.shipping-form');

                    //
                    // Submit the Shipping Address Form
                    //
                    var isMultiShip = $('#checkout-main').hasClass('multi-ship');
                    var formSelector = isMultiShip ?
                        '.multi-shipping .active form' : '.single-shipping .shipping-form';
                    var form = $(formSelector);
                    var stateDataValue = $('.shippingState option:selected').val();
                    $('.shippingState').attr('data-state-value', stateDataValue);

                    // Update state field value as "NA" if country selected without states
                    if ($('.shipping-form:visible .shippingState option').length <= 1 && $('.shippingState option').val().trim() == '') {
                        $('.shippingState option').val('N/A');
                    }
                    // Update postalCode field value as "NA" if country selected without postal code
                    var selectedCountryCode = $(formSelector).find('.shippingCountry option:selected').length && $(formSelector).find('.shippingCountry option:selected').attr('id');
                    var postalCodeExcludedCountries = window.resources.preferences.postalCodeHideCountries;
                    (postalCodeExcludedCountries && postalCodeExcludedCountries.includes(selectedCountryCode, 0)) ? $(formSelector).find('.shippingZipCode').val('N/A') : '';

                    if (isMultiShip && form.length === 0) {
                        // disable the next:Payment button here
                        $('body').trigger('checkout:disableButton', '.next-step-button button');
                        // in case the multi ship form is already submitted
                        var url = $('#checkout-main').attr('data-checkout-get-url');
                        $.ajax({
                            url: url,
                            method: 'GET',
                            success: function (data) {
                                // enable the next:Payment button here
                                $('body').trigger('checkout:enableButton', '.next-step-button button');

                                /*
                                * scenario: multiship - pickup store and delivary product in basket, update address btn and empty feild
                                * action: validate form before submit by save button click
                                */
                                if ($('.shipping-form .multi-ship-action-buttons .btn-save-multi-ship').is(':visible')) {
                                    var proceedNextStep = true;
                                    $('.shipping-address-block:visible').find("[required]").each(function () {
                                        if ($(this).val() === " " || $(this).val() === "") {
                                            $('button.btn-save-multi-ship:visible').click();
                                            proceedNextStep = false;
                                            $('body').trigger('checkout:disableButton', '.next-step-button button');
                                            return false;
                                        }
                                    });
                                    if (!proceedNextStep) {
                                        return false;
                                    }
                                }

                                if (!data.error) {
                                    $('body').trigger('checkout:updateCheckoutView',
                                        { order: data.order, customer: data.customer });
                                    defer.resolve();
                                } else if (data.message && $('.shipping-error .alert-danger').length < 1) {
                                    var errorMsg = data.message;
                                    var errorHtml = '<div class="alert alert-danger alert-dismissible valid-cart-error ' +
                                        'fade show" role="alert">' +
                                        '<button type="button" class="close" data-dismiss="alert" aria-label="Close">' +
                                        '<span aria-hidden="true">&times;</span>' +
                                        '</button>' + errorMsg + '</div>';
                                    $('.shipping-error').append(errorHtml);
                                    scrollAnimate($('.shipping-error'));
                                    defer.reject();
                                } else if (data.redirectUrl) {
                                    window.location.href = data.redirectUrl;
                                }

                                if ($('.store-pickup-container').length > 0 && ($('.shippingCountry').val() === '' || $('.shippingCountry').val() == window.Countries.defaultCountry)) {
                                    $('body').trigger('update:billingdefaultcountry');
                                }
                            },
                            error: function () {
                                // enable the next:Payment button here
                                $('body').trigger('checkout:enableButton', '.next-step-button button');
                                // Server error submitting form
                                defer.reject();
                            }
                        });
                    } else {
                        var shippingFormData = form.serialize();
                        var storeId = $('.store-details').attr('data-store-id') ? $('.store-details').attr('data-store-id') : '';
                        shippingFormData = shippingFormData + "&storeId=" + storeId;
                        if (shippingFormData.indexOf('stateCode') < 0 && $('.shipping-form:visible .shippingState option').length <= 1) {
                            shippingFormData = 'dwfrm_shipping_shippingAddress_addressFields_states_stateCode=N/A&' + shippingFormData;
                        }

                        $('body').trigger('checkout:serializeShipping', {
                            form: form,
                            data: shippingFormData,
                            callback: function (data) {
                                shippingFormData = data;
                            }
                        });
                        // disable the next:Payment button here
                        $('body').trigger('checkout:disableButton', '.next-step-button button');
                        $.ajax({
                            url: form.attr('action'),
                            type: 'post',
                            data: shippingFormData,
                            success: function (data) {
                                // enable the next:Payment button here
                                $('body').trigger('checkout:enableButton', '.next-step-button button');
                                if (window.resources.preferences.paymentProvider == 'salesforce') {
                                    updateBillingState(data);
                                }

                                setTimeout(function () {
                                    $("#billingAddressSelector").focus();
                                }, 500);

                                shippingHelpers.methods.shippingFormResponse(defer, data);
                                //Hiding state in shipping summary if it is N/A
                                if (data && data.address && data.address.stateCode == 'N/A') {
                                    $('.summary-details .address-summary .stateCode').addClass('d-none');
                                } else {
                                    $('.summary-details .address-summary .stateCode').removeClass('d-none');
                                }
                                //Hiding postalcode in shipping summary if it is N/A
                                if (data && data.address && data.address.postalCode == 'N/A') {
                                    $('.summary-details .address-summary .postalCode').addClass('d-none');
                                } else {
                                    $('.summary-details .address-summary .postalCode').removeClass('d-none');
                                }
                                //**************************** Cybersource condition **************************************************
                                if (window.resources.preferences.paymentProvider == 'cybersource') {
                                    $('.payment-form-fields .tooltip').addClass(' d-none ');
                                }

                                if (window.resources.preferences.segmentEnabled) {
                                    try {
                                        $('body').trigger('segment:event', {
                                            callback: 'shippingSubmit',
                                            data: { response: data, step: stage }
                                        });
                                    } catch (e) { console.log(e); }
                                }

                                if (window.resources.preferences.isGAEnabled) {
                                    $('body').trigger('ga:event', {
                                        callback: 'shippingSubmit',
                                        data: data
                                    });
                                }

                                if (data.form.valid) {
                                    updateBillingState(data);
                                }

                                var billingAddressSelected = $('#billingAddressSelector option:selected').data();
                                if (billingAddressSelected && billingAddressSelected.countryCode) {
                                    var countryCode = billingAddressSelected.countryCode || data.address.countryCode;
                                    if (countryCode === 'US') {
                                        $("input[type=tel]").inputmask("(999)-999-9999");
                                    } else {
                                        $("input[type=tel]").inputmask("remove");
                                    }
                                }

                                if ($('.store-pickup-container').length > 0 && ($('.shippingCountry').val() === '' || $('.shippingCountry').val() == window.Countries.defaultCountry)) {
                                    $('body').trigger('update:billingdefaultcountry');
                                }
                                const activeTab = $('.tab-pane.active').attr('id');
                                if (activeTab === 'RazorPay-content') {
                                    $('body').trigger('checkout:hideButton', '.next-step-button .submit-payment');
                                } else if (activeTab === 'COD-content') {
                                    $('body').trigger('checkout:showButton', '.next-step-button .submit-payment');
                                }
                            },
                            error: function (err) {
                                // enable the next:Payment button here
                                $('body').trigger('checkout:enableButton', '.next-step-button button');
                                if (err.responseJSON && err.responseJSON.redirectUrl) {
                                    window.location.href = err.responseJSON.redirectUrl;
                                }
                                // Server error submitting form
                                defer.reject(err.responseJSON);
                            }
                        });
                    }
                    return defer;
                } else if (stage === 'payment') {
                    //
                    // Submit the Billing Address Form
                    //
                    // add NA if no billing state found *handle-multicountries
                    if ($('.billingState option').length <= 1) {
                        $('.billingState option').val('N/A');
                        $('.billingState option').text('N/A');
                        $('.billingState').val('N/A').change();
                    }
                    // add NA if no billing Zipcode found
                    if ($('.billingZipCode').val() == '' && !$('.billingZipCode:visible').length) {
                        $('.billingZipCode').val('N/A');
                    }

                    formHelpers.clearPreviousErrors('.payment-form');

                    // if billingState is null, stripe credit card values is also null
                    if ($('.billingState').val() == ' ' || $('.billingState').val() == null) {
                        // to update select value, it should be visible, hence opening and updating
                        $('.btn-show-details:visible').click();

                        //updating the billing state value if billing state value is not empty
                        var shippingVal = $('.shippingState').data('state-value');
                        if (shippingVal != undefined && $('.billingState').val() != ' ') {
                            $('.billingState').val(shippingVal);
                        }
                    }

                    var billingAddressForm = $('#dwfrm_billing .billing-address-block :input').serialize();

                    $('body').trigger('checkout:serializeBilling', {
                        form: $('#dwfrm_billing .billing-address-block'),
                        data: billingAddressForm,
                        callback: function (data) {
                            if (data) {
                                billingAddressForm = data;
                            }
                        }
                    });

                    var contactInfoForm = $('#dwfrm_billing .contact-info-block :input').serialize();

                    $('body').trigger('checkout:serializeBilling', {
                        form: $('#dwfrm_billing .contact-info-block'),
                        data: contactInfoForm,
                        callback: function (data) {
                            if (data) {
                                contactInfoForm = data;
                            }
                        }
                    });

                    var activeTabId = $('.tab-pane.active').attr('id');
                    var paymentInfoSelector = '#dwfrm_billing .' + activeTabId + ' .payment-form-fields :input';
                    var paymentInfoForm = $(paymentInfoSelector).serialize();

                    $('body').trigger('checkout:serializeBilling', {
                        form: $(paymentInfoSelector),
                        data: paymentInfoForm,
                        callback: function (data) {
                            if (data) {
                                paymentInfoForm = data;
                            }
                        }
                    });

                    var paymentForm = billingAddressForm + '&' + contactInfoForm + '&' + paymentInfoForm;

                    if ($('.data-checkout-stage').data('customer-type') === 'registered') {
                        // if payment method is credit card
                        if ($('.payment-information').attr('data-payment-method-id') === 'CREDIT_CARD' && activeTabId != 'gift-cert-tab') {
                            if (!($('.payment-information').data('is-new-payment'))) {
                                var cvvCode = $('.saved-payment-instrument.' +
                                    'selected-payment .saved-payment-security-code').val();

                                if (cvvCode === '') {
                                    var cvvElement = $('.saved-payment-instrument.' +
                                        'selected-payment ' +
                                        '.form-control');
                                    cvvElement.addClass('is-invalid');
                                    scrollAnimate(cvvElement);
                                    defer.reject();
                                    return defer;
                                }

                                var $savedPaymentInstrument = $('.saved-payment-instrument' +
                                    '.selected-payment'
                                );

                                paymentForm += '&storedPaymentUUID=' +
                                    $savedPaymentInstrument.data('uuid');

                                paymentForm += '&securityCode=' + cvvCode;

                                var paymentFormParams = new URLSearchParams(paymentForm);
                                paymentFormParams.set('dwfrm_billing_creditCardFields_securityCode', cvvCode);
                                paymentForm = paymentFormParams.toString();
                            }
                        }
                    }
                    // disable the next:Place Order button here
                    $('body').trigger('checkout:disableButton', '.next-step-button button');

                    $.ajax({
                        url: $('#dwfrm_billing').attr('action'),
                        method: 'POST',
                        data: paymentForm,
                        success: function (data) {
                            // resetting hidden field value in checkout so that updated shipping address will be stored in basket
                            if ($('input[name="braintreePaypalShippingAddress"]').length > 0) {
                                $('input[name="braintreePaypalShippingAddress"]').removeAttr('value');
                            }

                            // enable the next:Place Order button here
                            $('body').trigger('checkout:enableButton', '.next-step-button button');
                            // look for field validation errors
                            if (data.error) {

                                if (data.redirectUrl) {
                                    window.location.href = data.redirectUrl;
                                }

                                if (data.fieldErrors.length) {
                                    data.fieldErrors.forEach(function (error) {
                                        if (Object.keys(error).length) {
                                            formHelpers.loadFormErrors('.payment-form', error);
                                        }
                                    });
                                }

                                if (data.serverErrors.length) {
                                    data.serverErrors.forEach(function (error) {
                                        $('.error-message').show();
                                        $('.error-message-text').text(error);
                                        scrollAnimate($('.error-message'));
                                    });
                                }

                                if (data.cartError) {
                                    window.location.href = data.redirectUrl;
                                }

                                defer.reject();
                            } else {
                                // Checking the feild error for billing page in Cybersoure because from cybersource cartridge they are forcefully passsing error as false.
                                if (window.resources.preferences.paymentProvider == 'cybersource') {
                                    // hiddenCCForm represents the hidden form which will not display the form when saved cards are available for registered user
                                    var hiddenCCForm = $('.credit-card-form')[0];
                                    if (hiddenCCForm && !hiddenCCForm.classList.contains('checkout-hidden')) {
                                        if (data.fieldErrors && data.fieldErrors.length) {
                                            data.fieldErrors.forEach(function (error) {
                                                if (Object.keys(error) && Object.keys(error).length) {
                                                    formHelpers.loadFormErrors('.payment-form', error);
                                                    defer.reject();
                                                }
                                            });
                                        }
                                    }
                                }
                                // ---- Start Affirm code section -----
                                if (window.resources.preferences.bnplProvider == 'affirm') {
                                    // Disable Affirm for preorder/backordered items
                                    if ($('fieldset.affirm-form').data('affirm-suppressed') && $('.affirm-payment-tab').hasClass('active')) {
                                        $('.affirm-not-available').addClass('alert-danger');
                                        defer.reject();
                                    }
                                }
                                // ---- End Affirm code section -----

                                //
                                // Populate the Address Summary
                                //
                                if (window.resources.preferences.isGiftCertEnabled && data.order.orderIsPaid) {
                                    $('body').trigger('checkout:updateCheckoutViewGC',
                                        { order: data.order, customer: data.customer, storePickupID: data.storePickupID });
                                } else {
                                    $('body').trigger('checkout:updateCheckoutView',
                                        { order: data.order, customer: data.customer, storePickupID: data.storePickupID });
                                }
                                if (data.renderedPaymentInstruments) {
                                    $('.stored-payments').empty().html(
                                        data.renderedPaymentInstruments
                                    );
                                }

                                if (data.customer.registeredUser
                                    && data.customer.customerPaymentInstruments.length
                                ) {
                                    $('.cancel-new-payment').removeClass('checkout-hidden');
                                }

                                if (window.resources.preferences.segmentEnabled) {
                                    try {
                                        $('body').trigger('segment:event', {
                                            callback: 'submitPayment',
                                            data: { response: data, step: stage }
                                        });
                                    } catch (e) { console.log(e); }
                                }

                                if (window.resources.preferences.isGAEnabled) {
                                    $('body').trigger('ga:event', {
                                        callback: 'submitPayment',
                                        data: data
                                    });
                                }

                                scrollAnimate();
                                defer.resolve(data);
                            }
                        },
                        error: function (err) {
                            // enable the next:Place Order button here
                            $('body').trigger('checkout:enableButton', '.next-step-button button');
                            if (err.responseJSON && err.responseJSON.redirectUrl) {
                                window.location.href = err.responseJSON.redirectUrl;
                            }
                        }
                    });

                    return defer;
                } else if (stage === 'placeOrder') {

                    // ---- Start Affirm code section -----
                    if (window.resources.preferences.bnplProvider == 'affirm') {
                        // return when affirm is not used
                        if ($('.payment-summary .js-affirm-payment-description').length > 0) {
                            return defer;
                        }
                        // return when vcn is enabled but complete
                        if ($('#affirm-config').data('vcnenabled') && !$('#vcn-data').data('vcncomplete')) {
                            return defer;
                        }
                    }
                    // ---- End Affirm code section -----

                    // disable the placeOrder button here
                    $('body').trigger('checkout:disableButton', '.next-step-button button');
                    $.ajax({
                        url: $('.place-order').data('action'),
                        method: 'POST',
                        success: function (data) {
                            // events to be triggered after place order call
                            $('body').trigger('checkout:afterOrderPlacementCall', data);
                            // enable the placeOrder button here
                            $('body').trigger('checkout:enableButton', '.next-step-button button');
                            if (data.error) {
                                if (data.cartError) {
                                    window.location.href = data.redirectUrl;
                                    defer.reject();
                                } else {
                                    // go to appropriate stage and display error message
                                    defer.reject(data);
                                }
                            } else {
                                var redirect = $('<form>')
                                    .appendTo(document.body)
                                    .attr({
                                        method: 'POST',
                                        action: data.continueUrl
                                    });

                                $('<input type="hidden">')
                                    .appendTo(redirect)
                                    .attr({
                                        name: 'orderID',
                                        value: data.orderID
                                    });

                                $('<input type="hidden">')
                                    .appendTo(redirect)
                                    .attr({
                                        name: 'orderToken',
                                        value: data.orderToken
                                    });

                                redirect.submit();
                                defer.resolve(data);
                            }
                        },
                        error: function () {
                            // enable the placeOrder button here
                            $('body').trigger('checkout:enableButton', $('.next-step-button button'));
                        }
                    });

                    return defer;
                }
                var p = $('<div>').promise(); // eslint-disable-line
                setTimeout(function () {
                    p.done(); // eslint-disable-line
                }, 500);
                return p; // eslint-disable-line
            },

            /**
             * Initialize the checkout stage.
             *
             * TODO: update this to allow stage to be set from server?
             */
            initialize: function () {
                // set the initial state of checkout
                members.currentStage = checkoutStages
                    .indexOf($('.data-checkout-stage').data('checkout-stage'));
                $(plugin).attr('data-checkout-stage', checkoutStages[members.currentStage]);

                $('body').on('click', '.submit-customer-login', function (e) {
                    e.preventDefault();
                    $('body').trigger('checkout:onSubmitCustomerLogin');
                    // Disabling login button to prevent multiple ajax call causing CSRF error
                    $(this).prop('disabled', true);
                    shippingStateInterval = setInterval(shippingStateIntervalFun, 100);
                    members.nextStage();
                });

                $('body').on('click', '.submit-customer', function (e) {
                    e.preventDefault();
                    $('body').trigger('checkout:onSubmitCustomerGuest');
                    $(this).prop('disabled', true);
                    members.nextStage();
                });

                //
                // Handle Payment option selection
                //
                $('input[name$="paymentMethod"]', plugin).on('change', function () {
                    $('.credit-card-form').toggle($(this).val() === 'CREDIT_CARD');
                });

                //
                // Handle Next State button click
                //
                $(plugin).on('click', '.next-step-button button', function () {
                    members.nextStage();
                });

                //
                // Handle Edit buttons on shipping and payment summary cards
                //
                $('.customer-summary .edit-button', plugin).on('click', function () {
                    $('.submit-customer').prop('disabled', false);
                    members.gotoStage('customer');
                });

                $('.shipping-summary .edit-button', plugin).on('click', function () {
                    if (!$('#checkout-main').hasClass('multi-ship')) {
                        $('body').trigger('shipping:selectSingleShipping');
                    }

                    members.gotoStage('shipping');
                });

                $('.payment-summary .edit-button', plugin).on('click', function () {
                    members.gotoStage('payment');
                });

                //
                // remember stage (e.g. shipping)
                //
                updateUrl(members.currentStage);

                //
                // Listen for foward/back button press and move to correct checkout-stage
                //
                $(window).on('popstate', function (e) {
                    //
                    // Back button when event state less than current state in ordered
                    // checkoutStages array.
                    //
                    if (e.state === null ||
                        checkoutStages.indexOf(e.state) < members.currentStage) {
                        members.handlePrevStage(false);
                        if (checkoutStages[members.currentStage] === 'customer') {
                            $('.submit-customer').prop('disabled', false);
                        }
                    } else if (checkoutStages.indexOf(e.state) > members.currentStage) {
                        // Forward button  pressed
                        members.handleNextStage(false);
                    }
                });

                //
                // Set the form data
                //
                plugin.data('formData', formData);

            },

            /**
             * The next checkout state step updates the css for showing correct buttons etc...
             */
            nextStage: function () {
                var promise = members.updateStage();

                promise.done(function () {
                    // Update UI with new stage
                    if ($('.error-message .braintree-error').length == 0) {
                        $('.error-message').hide();
                    }
                    members.handleNextStage(true);
                });

                promise.fail(function (data) {
                    // show errors
                    if (data) {
                        if (data.errorStage) {
                            members.gotoStage(data.errorStage.stage);

                            if (data.errorStage.step === 'billingAddress') {
                                var $billingAddressSameAsShipping = $(
                                    'input[name$="_shippingAddressUseAsBillingAddress"]'
                                );
                                if ($billingAddressSameAsShipping.is(':checked')) {
                                    $billingAddressSameAsShipping.prop('checked', false);
                                }
                            }
                        }

                        if (data.errorMessage) {
                            $('.error-message').show();
                            $('.error-message-text').text(data.errorMessage);
                            if (data.redirectUrl) {
                                window.location.replace(data.redirectUrl);
                            }
                        }
                    }
                });
            },

            /**
             * The next checkout state step updates the css for showing correct buttons etc...
             *
             * @param {boolean} bPushState - boolean when true pushes state using the history api.
             */
            handleNextStage: function (bPushState) {
                if (members.currentStage < checkoutStages.length - 1) {
                    // move stage forward
                    var isOnlyGiftCertItems = $('.isOnlyGiftCertItems').val();
                    if (members.currentStage === 0 && isOnlyGiftCertItems === 'true') {
                        members.gotoStage('payment');
                    } else {
                        members.currentStage++;
                    }
                    //
                    // show new stage in url (e.g.payment)
                    //
                    if (bPushState) {
                        updateUrl(members.currentStage);
                    }
                }

                // Set the next stage on the DOM
                $(plugin).attr('data-checkout-stage', checkoutStages[members.currentStage]);

                $('body').trigger('updated:nextStage');

                var shippingStateSelectEle = $('.shippingState').val();
                if (shippingStateSelectEle == '' || shippingStateSelectEle == null) {

                    // Updating the empty country feild with default country
                    $('body').trigger('update:shippingdefaultcountry');
                }
            },

            /**
             * Previous State
             */
            handlePrevStage: function () {
                if (members.currentStage > 0) {
                    // move state back
                    members.currentStage--;
                    updateUrl(members.currentStage);
                    var cartUrl = $('#checkout-main').attr('data-checkout-get-carturl');

                    // if user clicks back button from payment section and cart containing Gift Certificate only, then redirecting to cart page.
                    if ((checkoutStages[members.currentStage] === 'shipping' && $('.isOnlyGiftCertItems').val() === 'true')) {
                        $('.submit-shipping').prop('disabled', true); // Disabling the Button for not processing the further actions.
                        window.location.href = cartUrl;
                    }

                    // if user clicks back button, then redirecting to cart page
                    if ($('#checkout-main').data('customer-type') === 'registered') {
                        if (checkoutStages[members.currentStage] === 'customer') {
                            window.location.href = cartUrl;
                        }
                    }
                }

                $(plugin).attr('data-checkout-stage', checkoutStages[members.currentStage]);
            },

            /**
             * Use window history to go to a checkout stage
             * @param {string} stageName - the checkout state to goto
             */
            gotoStage: function (stageName) {
                members.currentStage = checkoutStages.indexOf(stageName);
                updateUrl(members.currentStage);
                $(plugin).attr('data-checkout-stage', checkoutStages[members.currentStage]);
            }
        };

        //
        // Initialize the checkout
        //
        members.initialize();

        return this;
    };
}(jQuery));


var exports = {
    initialize: function () {
        $('#checkout-main').checkout();
    },

    updateCheckoutView: function () {
        $('body').on('checkout:updateCheckoutView checkout:updateCheckoutViewGC', function (e, data) {
            if (data.csrfToken) {
                $("input[name*='csrf_token']").val(data.csrfToken);
            }
            customerHelpers.methods.updateCustomerInformation(data.customer, data.order);
            shippingHelpers.methods.updateMultiShipInformation(data.order);
            summaryHelpers.updateTotals(data.order.totals);
            if (window.resources.preferences.isGiftCertEnabled && data.order.gcPaymentInstrument.gcPIs && data.order.gcPaymentInstrument.gcPIs.length > 0) {
                summaryHelpers.updateGcTotals(data.order);
            }
            data.order.shipping.forEach(function (shipping) {
                shippingHelpers.methods.updateShippingInformation(
                    shipping,
                    data.order,
                    data.customer,
                    data.options,
                    data.storePickupID
                );
                //code to update data-state-value if any change happened in billing through paypal
                if ((shipping && shipping.shippingAddress && shipping.shippingAddress.stateCode) && ($('input[value=' + shipping.UUID + ']').length > 0)) {
                    $('input[value=' + shipping.UUID + ']').each(function (formIndex, el) {
                        var form = el.form;
                        if (!form) return;
                        $('select[name$=_stateCode]', form).attr('data-state-value', shipping.shippingAddress.stateCode);
                    });
                }

                // Country Phone Number Code
                if (shipping && shipping.shippingAddress && shipping.shippingAddress.countryCode && shipping.shippingAddress.countryCode.value != '' && window.resources.preferences.restrictedCountries.indexOf(shipping.shippingAddress.countryCode.value.toString().toUpperCase()) == -1 && shipping.shippingAddress.countryPhoneNumCode && shipping.shippingAddress.phone) {
                    var shippingCountryPhoneNumber = shipping.shippingAddress.countryPhoneNumCode;
                    var phoneNumber = shipping.shippingAddress.phone;
                    if (shipping.shippingAddress.countryPhoneNumCode.toString().includes('+')) {
                        shippingCountryPhoneNumber = shipping.shippingAddress.countryPhoneNumCode.replace(/\D/g, '');
                        shippingCountryPhoneNumber = '+' + shippingCountryPhoneNumber;
                    }
                    if (shipping.shippingAddress.phone.toString().includes('+')) {
                        phoneNumber = shipping.shippingAddress.phone.replace(/\D/g, '');
                    }

                        $('select[name$=_countryPhoneNumCode]', '.shipping-form:visible').val(shippingCountryPhoneNumber);
                        $('.summary-details .shipping-phone').text(shippingCountryPhoneNumber + ' ' + phoneNumber);
                }
            });
            billingHelpers.methods.updateBillingInformation(
                data.order,
                data.customer,
                data.options
            );
            if (data.order.billing.billingAddress.address && window.resources.preferences.restrictedCountries.indexOf(data.order.billing.billingAddress.address.countryCode.value.toString().toLowerCase()) == -1 && data.order.billing.billingAddress.address.countryPhoneNumCode && data.order.billing.billingAddress.address.phone) {
                var billingCountryPhoneCode = data.order.billing.billingAddress.address.countryPhoneNumCode;
                var billingPhoneNumber = data.order.billing.billingAddress.address.phone;
                if (data.order.billing.billingAddress.address.countryPhoneNumCode.toString().includes('+')) {
                    billingCountryPhoneCode = data.order.billing.billingAddress.address.countryPhoneNumCode.replace(/\D/g, '');
                    billingCountryPhoneCode = '+' + billingCountryPhoneCode;
                }
                var selectedBillingAddress = $('#billingAddressSelector').find(':selected');
                if (selectedBillingAddress.length == 1 && selectedBillingAddress.attr('data-country-phonenum-code') == '') {
                    selectedBillingAddress.attr('data-country-phonenum-code', billingCountryPhoneCode)
                }
                if (billingPhoneNumber.toString().includes('+')) {
                    billingPhoneNumber = billingPhoneNumber.toString().replace('+', '');
                }
                $('.order-summary-phone').text(billingCountryPhoneCode + ' ' + billingPhoneNumber);
            }

            // To update the quantity in checkout order summary PLI if any changes done on cart PLI in other tab
            if (data.order.items.items.length) {
                data.order.items.items.forEach(item => {
                    if ($('.product-line-item .qty-card-quantity-count').length) {
                        $('.product-line-item[data-product-line-item=' + item.UUID + '] .qty-card-quantity-count').empty().html(item.quantity);
                    }
                });
            }

            // Adyen
            if (window.resources.preferences.paymentProvider == 'adyen') {
                //make an call to adyen to get adyen payment methods
                var currentStage = window.location.search.substring(window.location.search.indexOf('=') + 1);
                if (currentStage === 'customer') {
                    if (data.order.items.items.length == 0 && data.order.giftCertificateItems.length > 0) {
                        adyenCheckout.renderGenericComponent();
                    }
                } else if (currentStage === ('shipping' || 'payment')) {
                    adyenCheckout.renderGenericComponent();
                }
            }

            billingHelpers.methods.updatePaymentInformation(data.order, data.options);
            summaryHelpers.updateOrderProductSummaryInformation(data.order, data.options);
            if (window.resources.preferences.isGiftCertEnabled && data.order.giftCertificateItems && data.order.giftCertificateItems.length > 0) {
                summaryHelpers.updateOrderGCSummaryInformation(data.order, data.options);
            }
        });
    },

    disableButton: function () {
        $('body').on('checkout:disableButton', function (e, button) {
            $(button).prop('disabled', true);
        });
    },

    hideButton: function () {
        $('body').on('checkout:hideButton', function (e, button) {
            $(button).hide();
        });
    },

    showButton: function () {
        $('body').on('checkout:showButton', function (e, button) {
            $(button).show();
        });
    },

    enableButton: function () {
        $('body').on('checkout:enableButton', function (e, button) {
            $(button).prop('disabled', false);
        });
    },
    updateDefaultShippingCountry: function () {
        $('body').on('update:shippingdefaultcountry', function () {
            var countruSelectEle = $('.shippingCountry');
            if (onloadDefaultCountry || countruSelectEle.val() == null) {
                var defaultCountry = $('.shippingCountry').val() || window.Countries.defaultCountry;
                $.each(countruSelectEle.find('option'), function (index, optionElement) {
                    if (optionElement.id == defaultCountry) {
                        $(optionElement).prop('selected', true);
                        $(optionElement).trigger('change');
                        return;
                    }
                });
                onloadDefaultCountry = false;
            }
        });
    },
    updateDefaultBillingCountry: function () {
        $('body').on('update:billingdefaultcountry', function () {
            // updates to default country, irrespective of Countries custom object order
            var countruSelectEle = $('.billingCountry');
            var stateSelectEle = $('.billingState');
            var defaultCountry = window.Countries.defaultCountry;
            stateSelectEle.attr('selected-state', '');
            $.each(countruSelectEle.find('option'), function (index, optionElement) {
                if (optionElement.id == defaultCountry) {
                    $(optionElement).prop('selected', true);
                    $(optionElement).trigger('change');
                    return;
                }
            });
        });

        // page refresh scenario on billing page
        $(window).on('load', function () {
            if ($('.store-pickup-container').length > 0 && ($('.shippingCountry').val() === '' || $('.shippingCountry').val() == window.Countries.defaultCountry)) {
                $('body').trigger('update:billingdefaultcountry');
            }
        });
    }
};

[customerHelpers, billingHelpers, shippingHelpers, addressHelpers].forEach(function (library) {
    Object.keys(library).forEach(function (item) {
        if (typeof library[item] === 'object') {
            exports[item] = $.extend({}, exports[item], library[item]);
        } else {
            exports[item] = library[item];
        }
    });
});

if(window.resources.preferences.shipRocketEnable) {
    function fetchShippingRates(zipcode) {
        var shippingDropdown = $('#shiprocket-shipping-options');
        shippingDropdown.empty();
        shippingDropdown.css('color', '');
        shippingDropdown.append('<option value="">Fetching shipping rates...</option>');
    
        $.ajax({
            url: window.resources.urls.getShipRocketRates,
            method: 'GET',
            data: { 
                zipcode: zipcode,
                isZipCodeUpdated: true },
            success: function (data) {
                shippingDropdown.empty();
                
                if (data && data.renderedShippingMethods && data.totals) {
                    shippingDropdown.append(data.renderedShippingMethods);
                    $('body').trigger('checkout:enableButton', '.next-step-button button');
                    $('.shipping-total-cost').text(data.totals.totalShippingCost);
                    if(data.totals.shippingLevelDiscountTotal.value > 0) {
                        $('.shipping-discount').removeClass('hide-shipping-discount');
                        $('.shipping-discount-total').text('- ' + data.totals.shippingLevelDiscountTotal.formatted);
                    } else if (data.totals.shippingLevelDiscountTotal.value == 0) {
                        $('.shipping-discount').addClass('hide-shipping-discount');
                    }
                    $('.grand-total-sum').text(data.totals.grandTotal);
                } else {
                    shippingDropdown.append('<option value="">No available shipping rates. Please update your shipping address to get the shipping methods</option>');
                }
            },
            error: function () {
                shippingDropdown.empty();
                shippingDropdown.css('color', 'red');
                shippingDropdown.append('<option value="">Error fetching rates. Please update your zip code to get the shipping methods</option>');
                updateBasketTotal(0,' ');
                $('body').trigger('checkout:disableButton', '.next-step-button button');
            }
        });
    }
    
    function updateBasketTotal(shippingCost,selectedCourier) {
        $.ajax({
            url: window.resources.urls.updateBasketTotals,
            method: 'GET',
            data: { 
                shippingCost: shippingCost,
                selectedCourier: selectedCourier },
            success: function (data) {
                if (data && data.totals) {
                    $('.shipping-total-cost').text(data.totals.totalShippingCost);
                    if(data.totals.shippingLevelDiscountTotal.value > 0) {
                        $('.shipping-discount').removeClass('hide-shipping-discount');
                        $('.shipping-discount-total').text('- ' + data.totals.shippingLevelDiscountTotal.formatted);
                    } else if (data.totals.shippingLevelDiscountTotal.value == 0) {
                        $('.shipping-discount').addClass('hide-shipping-discount');
                    }
                    $('.grand-total-sum').text(data.totals.grandTotal);
                } else {
                    
                }
            },
            error: function () {
                
            }
        });
    }
    
    $(document).ready(function () {
        $(document).on('change', '#shippingZipCodedefault', function () {
            var newZip = $(this).val();
            if (newZip.length >= 5) {
                fetchShippingRates(newZip);
            }
        });
    });
    
    $('body').on('change', '#shiprocket-shipping-options', function () {
        var element = $('input[name="shippingMethod"]:checked');
        var selectedRate = element.data('cost');
        var selectedCourier = element.val();
        updateBasketTotal(selectedRate,selectedCourier);
    });
}

$(document).ready(function () {
    $('.razorpay-tab').on('click', function () {
        $('body').trigger('checkout:hideButton', '.next-step-button .submit-payment');
    });

    $('.cod-tab').on('click', function () {
        $('body').trigger('checkout:showButton', '.next-step-button .submit-payment');
    });
});

module.exports = exports;
