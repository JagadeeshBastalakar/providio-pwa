
/**
 * TODO:
 *
 * This is the only place where custom logic or code related to checkout is allowed.
 *
 */

require('../thirdParty/inputmask');
var baseLogin = require('base/login/login');
var login = require('../login/login');
var countriesandregions = require('./countriesandregions');
var shippingStateInterval = setInterval(shippingStateIntervalFun, 100);

//clone braintree credit card session option here
var selectCreditcard = $('#braintreeCreditCardList');
var optionToHide = selectCreditcard.find('option.used-creditcard-account-hide');
var clonedOption = optionToHide.clone();
var sessionaccount = $('#braintreeSessionCreditAccount').attr('data-session-account');
var abort;

function shippingStateIntervalFun() {
    var shippingStateVal = $('.shippingState').val();

    if (window.resources.preferences.noAddressSuggestion && shippingStateVal != '' && shippingStateVal != null && $('.shippingState option').length > 2) {
        // Updating the empty state feild with selected addres state value
        var storeStateVal = $('.shipping-form').closest('.store-pickup-container');
        if (!storeStateVal) {
            $('.shippingState').change().val(shippingStateVal);
        }
        clearInterval(shippingStateInterval);
    }
}

function braintreeCardListChange() {
    var $creditCardList = document.querySelector('#braintreeCreditCardList');
    var $creditCardFields = document.querySelector('.js_braintree_creditCardFields');
    var creditCardOption = $creditCardList.selectedOptions[0];
    var creditCardOptionID = creditCardOption.id;

    switch (creditCardOptionID) {
        // When buyer selected "new cc"
        case 'newCardAccount':
            // Hide 'toDisplay' fields
            $creditCardFields.style.display = '';
            //Append option if user clicks on Add new card
            if ($('#braintreeCreditCardList option[value="sessioncard"]').length == 0 && sessionaccount) {
                selectCreditcard.append(clonedOption);
            }
            break;
        case 'braintreeSessionCreditAccount':
            $creditCardFields.style.display = '';
            break;
        // Case for saved credit cards
        default:
            $creditCardFields.style.display = 'none';
            break;
    }
}

function braintreeCreditCardFieldsDisplay() {
    var $creditCardList = document.querySelector('#braintreeCreditCardList');

    $creditCardList.addEventListener('change', function () {
        braintreeCardListChange();
    });

    braintreeCardListChange();
    //Removing sessioncard select option in dropdown if user clicks on sleect box
    $('#braintreeCreditCardList').on('click touchend', function () {
        clonedOption = optionToHide.clone();
        $("#braintreeCreditCardList option.used-creditcard-account-hide").remove();
    }).on('blur', function () {
        //Append select option here while closing the select box if session option not available
        if ($('#braintreeCreditCardList option[value="sessioncard"]').length == 0 && sessionaccount) {
            selectCreditcard.append(clonedOption);
        }
    });
}

function isGift() {
    $('.gift').on('change', function () {
        var form = $(this).closest('form');
        if (this.checked) {
            $(this).val('true');
        } else {
            $(this).val('false');
            $(form).find('.gift-message textarea').val('');
        }
    });

    $('.single-shipping .addressSelector').on('change', function () {
        $('.gift').prop('checked', false);
        $('.gift').val('false');
    });
}

function countrySelect(targetElement, form) {
    countriesandregions.initCountriesAndRegions();
    if (!form) {
        var form = targetElement[0].form;
    }
    var selectedOption;
    if (targetElement) {
        selectedOption = targetElement;
    } else {
        selectedOption = $('option:selected', this);
    }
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
            // to change the state feild options
            $('.shippingCountry:visible').each(function () {
                $('.shippingCountry').trigger('change');
            });

            $('.billingCountry:visible').each(function (i, e) {
                if (!$('.billingCountry:visible').val()) {
                    defaultCountrySelect($(e));
                }
                $('.billingCountry').trigger('change');
            });
        }

        if (attr == 'stateCode') {
            var stateCode = attrs[attr];
            if (stateCode.trim() == '' && selectedOption.val() == 'manual-entry') {
                //updating space to select province option
                $('[name$=' + element + ']', form).val(' ');
            } else {
                if (stateCode != "") {
                    $('[name$=' + element + ']', form).val(stateCode);
                } else {
                    $('[name$=' + element + ']', form).val(' ');
                }
            }
            return;
        }
    });
}

function defaultCountrySelect(formType) {
    var defaultCountry = window.Countries.defaultCountry;
    $.each(formType.find('option'), function (index, optionElement) {
        if (optionElement.id == defaultCountry) {
            $(optionElement).prop('selected', true);
            $(optionElement).trigger('change');
            return;
        }
    });
}

function countryStateUpdate() {
    $('.shipping-address-block:visible').each(function () {
        if ($(this).find('.shippingState').val() == ' ' || $(this).find('.shippingState').val() == '' || $(this).find('.shippingState').val() == null) {
            defaultCountrySelect($('.shippingCountry'));
        }
    });
}

function validateShippingForm($changedEle) {
    var fname = $changedEle.closest('form').find('.shippingFirstName').val();
    var lname = $changedEle.closest('form').find('.shippingLastName').val();
    var addressOne = $changedEle.closest('form').find('.shippingAddressOne').val();
    var stateCode = $changedEle.closest('form').find('.shippingState').val();
    var addressCity = $changedEle.closest('form').find('.shippingAddressCity').val();
    var zipCode = $changedEle.closest('form').find('.shippingZipCode').val();
    var phoneNumber = $changedEle.closest('form').find('.shippingPhoneNumber').val();
    var phoneRegex = /\(?\d{3}\)?-? *\d{3}-? *-?\d{4}/g;

    if (fname == '' || lname == '' || addressOne == '' || stateCode == '' || addressCity == '' || zipCode == '' || phoneNumber == '' || !(phoneNumber.match(phoneRegex))) {
        if (window.resources.preferences.paymentProvider != 'salesforce') {
            $('body').trigger('checkout:disableButton', '.next-step-button button');
        }
    } else {
        $('body').trigger('checkout:enableButton', '.next-step-button button');
    }
}

function handlePhoneMask() {
    // mask phone number field
    var disableMasking = $('input[type=tel]').attr('data-disableMasking');

    // *handle-multicountries - remove mask as ph format changes for differnt country
    if (disableMasking == 'true' || $('select[name$="_country"]:visible').val() !== 'US') {
        $('input[type=tel]').inputmask("remove");
    } else {
        $('input[type=tel]').inputmask('(999)-999-9999');
    }
}
module.exports = {

    // add customer login page specific code changes
    customer: function () {
        // reset password
        login.resetPassword();
        login.clearResetForm();
    },

    // shipping form input fields for enter button disable
    enterButtonDisable: function () {
        $(window).keydown(function (event) {
            if (event.keyCode == 13) {
                event.preventDefault();
                return false;
            }
        });
    },

    // add shipping page specific code changes
    shipping: function () {

        // to add Phone format
        handlePhoneMask();
        $('select[name$="_country"]').on('change', function () {
            handlePhoneMask();
        });

        $('.single-shipping .addressSelector').on('change', function () {
            $(this).find('option').removeAttr('selected');
            var selectedValue = $(this).val();
            $.each($(this).find('option'), function (index, optionElement) {
                if (optionElement.value == selectedValue) {
                    $(optionElement).attr('selected', 'selected');
                    return;
                }
            });
            let targetElement = $('#shipmentSelector-default').find('option:selected');
            var form = $(this).parents('form');
            countrySelect(targetElement, form);
        });


        // gift message change event
        isGift();

        $('.btn-add-new').on('click', function () {
            var form = $(this).closest('form');
            form.attr('data-address-mode', 'new');

            let formType = $(this).closest('.shipping-address').find('.shippingCountry');
            defaultCountrySelect(formType);
            $(this).closest('.shipping-address').find('.shippingState option:first-child').prop('selected', false).prop('selected', true);
            $('.shipping-address-block:visible').each(function () {
                if ($(this).find('.shippingState').val() == ' ' || $(this).find('.shippingState').val() == '' || $(this).find('.shippingState').val() == null) {
                    $('form.shipping-form .shippingState option:first-child').prop('selected', true);
                }
            });
            $('form.shipping-form .shippingState option:first-child').prop('selected', true);
            $('.shipping-address-block:visible').each(function () {
                $('body').trigger('update:shippingdefaultcountry');
                $('.shippingState option:first-child').prop('selected', true);
            });
            $('.billing-address-block:visible').each(function () {
                $('body').trigger('update:billingdefaultcountry');
                $('.billingState option:first-child').prop('selected', true);
            });
            if (window.resources.preferences.paymentProvider === 'salesforce' && ($('#checkout-main').hasClass('commercepayments'))) {
                abort = true;
            }
        });

        $('.single-shipping .addressSelector').on('change', function () {
            $(this).find('option').removeAttr('selected');
            var selectedValue = $(this).val();
            $.each($(this).find('option'), function (index, optionElement) {
                if (optionElement.value == selectedValue) {
                    $(optionElement).attr('selected', 'selected');
                    return;
                }
            });
            let targetElement = $('#shipmentSelector-default').find('option:selected');
            var form = $(this).parents('form');
            countrySelect(targetElement, form);
        });

        $('.shipping-summary .edit-button').on('click', function () {
            //Below countries initialize required for paypal address country change and edit have to reinitialize
            countriesandregions.initCountriesAndRegions();
            handlePhoneMask();
            var stateCodeID = $('.shippingState').attr('data-state-value');
            $('.shippingState').attr('selected-state', stateCodeID);
            $.each($('.shippingState').find('option'), function (index, optionElement) {
                if (optionElement.id == stateCodeID) {
                    $(optionElement).prop('selected', true);
                    return;
                }
            });
            // Update the state value if it is empty and if Google auto suggestions are not present
            if (window.resources.preferences.noAddressSuggestion) {
                shippingStateInterval = setInterval(shippingStateIntervalFun, 100);
                var shippingAddressOne = $('.shippingAddressOne').val();
                var shippingStateItem = $('.shippingState').attr('value').trim();
                if (shippingStateItem == '' && shippingAddressOne != '' && $('.shipping-address-block').is(':visible')) {
                    var shippingStateValue = $('.shippingState').attr('data-state-value');
                    $('.shippingState').val(shippingStateValue);
                }
            }
        });

        if ($('.shippingState').attr('selected-state') == 'null') {
            let formType = $('.shippingCountry');
            defaultCountrySelect(formType);
        }

        $('.single-shipping .shipping-form .btn-show-details').on('click', function () {
            let targetElement = $('#shipmentSelector-default').find('option:selected');
            countrySelect(targetElement);
        });

        // disable button if detials incorrect/not entered on page refresh
        if ($('.ship-to-message').is(':visible') && !$('.ship-to-message').text().length == 0) {
            $('body').trigger('checkout:disableButton', '.next-step-button button');
        }

        $('.btn-show-details').on('click', function () {
            var eleState = $('.multi-shipping [data-address-mode = "details"] .shippingState');
            if ($('.data-checkout-stage').data('customer-type') === 'registered' && $('.data-checkout-stage').hasClass('multi-ship')) {
                if (eleState.val() == ' ') {
                    eleState.val(eleState.attr('selected-state'));
                }
            }
            //Update the text to state field if user clicks on save without state select and then click on update address button
            if ($('.shipping-address-block .shippingState').hasClass('is-invalid')) {
                $('.shippingCountry').trigger('change');
            }
        });

        $('.btn-cancel-multi-ship-address').on('click', function () {
            var eleState = $('.multi-shipping [data-address-mode = "details"] .shippingState');
            var eleContry = $('.multi-shipping [data-address-mode = "details"] .shippingCountry');
            if ($('.data-checkout-stage').hasClass('multi-ship')) {
                if (eleState.val() == null) {
                    eleContry.trigger('change');
                }
            }
        });
    },

    // Updating and persisting the state feild in Shipping form
    updateState: function () {
        $('body').on('change', '.shipping-input-form .shippingState', function () {
            var stateVal = $(this).val();
            $(this).attr('data-state-value', stateVal).attr('selected-state', stateVal).attr('data-statecode', stateVal).attr('value', stateVal);
        });

        var clearErr = setInterval(() => {
            if (abort) {
                if (!$('.shippingCountry:visible').val() || !$('.shippingState:visible').val()) {
                    let formType = $('.shippingCountry:visible');
                    defaultCountrySelect(formType);
                    $('.shippingState:visible option:first-child').prop('selected', true);
                    abort = false;
                    // clearInterval(clearErr);
                }
            }
        }, 100);
    },

    // add billing page specific code changes
    billing: function () {

        $('.payment-form .addressSelector').on('change', function () {
            // commented below line to display selected address values in billing dropdown in ios
            // $(this).find('option').removeAttr('selected');
            var selectedValue = $(this).val();
            $.each($(this).find('option'), function (index, optionElement) {
                if (optionElement.value == selectedValue) {
                    $(optionElement).prop('selected', true);
                    return;
                }
            });
            var phoneCountryCode = $(this).closest('form[name$=dwfrm_billing]').length ? $(this).closest('form[name$=dwfrm_billing]').find('select[name$=_countryPhoneNumCode]') : '';
            if(phoneCountryCode.length){
                if(window.resources.preferences.restrictedCountries.includes($(this).find('option:selected').data('countryCode'))){
                    phoneCountryCode.closest('.form-group').parent().addClass('d-none');
                } else {
                    phoneCountryCode.closest('.form-group').parent().removeClass('d-none');
                }
            }

            let targetElement = $('#billingAddressSelector').find('option:selected');
            countrySelect(targetElement);
            var billingAddressSelected = targetElement.data();
            if (billingAddressSelected && billingAddressSelected.countryCode) {
                var countryCode = billingAddressSelected.countryCode;
                if (countryCode === 'US') {
                    $("input[type=tel]").inputmask("(999)-999-9999");
                } else {
                    $("input[type=tel]").inputmask("remove");
                }
            }
        });

        // Setting the Default Country in Billing Page When we have only GC lineitem in Cart
        if ($('input.isOnlyGiftCertItems').length && $('input.isOnlyGiftCertItems').val() == 'true') {
            var countruSelectEle = $('.payment-form').find('.billingCountry');
            var addressOneEle = $('.payment-form').find('.billingAddressOne');
            if (countruSelectEle.val() == null || countruSelectEle.val() == '' || addressOneEle.val() == null || addressOneEle.val() == '') {
                var defaultCountry = window.Countries.defaultCountry;
                $.each(countruSelectEle.find('option'), function (index, optionElement) {
                    if (optionElement.id == defaultCountry) {
                        $(optionElement).prop('selected', true);
                        $(optionElement).trigger('change');
                        return;
                    }
                });
            }
        }
    },

    // add payment page specific code changes
    payment: function () {
        // ---- Start Braintree code section -----
        if (window.resources.preferences.paymentProvider == 'braintree') {
            try {
                braintreeCreditCardFieldsDisplay();
            } catch (e) {
                console.error(e);
            }
        }
        // ---- End Braintree code section -----

        $('.payment-form .btn-show-details').on('click', function () {
            let targetElement = $('#billingAddressSelector').find('option:selected');
            countrySelect(targetElement);
        });

        $('body').on('click', '.payment-summary .edit-button', function () {
            if ($('.payment-summary .payment-details-stripe').text().includes('Credit')) {
                $('.payment-options .nav-item[data-method-id="CREDIT_CARD"] .credit-card-tab').trigger('click');
            } else if ($('.payment-summary .payment-details-stripe').text().includes('Cash on Delivery')) {
                $('.payment-options .nav-item[data-method-id="COD"] .cod-tab').trigger('click');
            }
            if (window.resources.preferences.paymentProvider === "adyen") {
                var adyenCheckout = require('link_adyen/adyenCheckout');
                adyenCheckout.renderGenericComponent();
            }
        });
    },

    // updating the state field
    stateFieldUpdate: function () {
        if (window.resources.preferences.paymentProvider == 'cybersource') {
            $('.multi-shipping .addressSelector, .shippingState').on('change', function () {
                validateShippingForm($(this));
            });
        }
    },

    validateShippingFormOnStateChange: function () {
        // disable button if state is empty on edit
        if(!window.resources.preferences.shipRocketEnable) {
            $('.shipping-input-form .shippingState').on('change', function () {
                validateShippingForm($(this));
            });
        }
    }
};
