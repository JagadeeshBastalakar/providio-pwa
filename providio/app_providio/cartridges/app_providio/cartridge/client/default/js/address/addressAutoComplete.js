'use strict';

var constants = {
    SHIPPING_ADDRESS_FORM: '.shipping-form',
    BILLING_ADDRESS_FORM: '#dwfrm_billing',
    ACCOUNT_ADDRESS_FORM: '.address-form',
    PAYMENT_ADDRESS_FORM: '.payment-form',
    ADDRESS_AUTOPOPULATE_ELEMENT: 'input[name$=_address1]',
    ADDRESSTITLE_ELEMENT: 'input[name$=_title]',
    ADDRESS1_ELEMENT: 'input[name$=_address1]',
    ADDRESS2_ELEMENT: 'input[name$=_address2]',
    COUNTRY_ELEMENT: 'select[name$=_country]',
    COUNTRY_CODE_ELEMENT: 'select[name$=_countryPhoneNumCode]',
    STATE_ELEMENT: 'select[name$=_stateCode]',
    CITY_ELEMENT: 'input[name$=_city]',
    POSTAL_ELEMENT: 'input[name$=_postalCode]',
    SHIPPING_ADDRESS_AUTOCOMPLETE_ENABLED: googleServices.shippingAddressAutoComplete,
    BILLING_ADDRESS_AUTOCOMPLETE_ENABLED: googleServices.billingAddressAutoComplete,
    ACCOUNT_ADDRESS_AUTOCOMPLETE_ENABLED: googleServices.accountAddressAutoComplete,
    PAYMENT_ADDRESS_AUTOCOMPLETE_ENABLED: googleServices.paymentAddressAutonComple,
};

function getCountries(form, baseObj) {
    if (!form) {
        return;
    };

    var countriesObj = $(constants.COUNTRY_ELEMENT, form);
    if (baseObj.vars && baseObj.vars.COUNTRY_ELEMENT) {
        countriesObj = $(baseObj.vars.COUNTRY_ELEMENT, form);
    }

    var selectedOption = countriesObj.find('option:selected:not(:disabled):not(:hidden)');
    if (!selectedOption.length) {
        selectedOption = countriesObj.find('option');
    }

    return $.map(selectedOption, function (option) {
        return option.value ? option.value.toLowerCase() : null;
    });
}

function updateAddress(address, form, baseObj) {
    if (!form) {
        return
    };

    // update address title
    if (baseObj.vars && baseObj.vars.ADDRESSTITLE_ELEMENT) {
        $(baseObj.vars.ADDRESSTITLE_ELEMENT, form).val(address.title);
    } else {
        $(constants.ADDRESSTITLE_ELEMENT, form).val(address.title);
    }

    // update address1
    if (baseObj.vars && baseObj.vars.ADDRESS1_ELEMENT) {
        $(baseObj.vars.ADDRESS1_ELEMENT, form).val(address.address1);
    } else {
        $(constants.ADDRESS1_ELEMENT, form).val(address.address1);
    }

    // update address2
    if (baseObj.vars && baseObj.vars.ADDRESS2_ELEMENT) {
        $(baseObj.vars.ADDRESS2_ELEMENT, form).val(address.address2);
    } else {
        $(constants.ADDRESS2_ELEMENT, form).val(address.address2);
    }

    // update city
    if (baseObj.vars && baseObj.vars.CITY_ELEMENT) {
        $(baseObj.vars.CITY_ELEMENT, form).val(address.city);
    } else {
        $(constants.CITY_ELEMENT, form).val(address.city);
    }

    // update postal
    if (baseObj.vars && baseObj.vars.POSTAL_ELEMENT) {
        var c = window.Countries[address.country];
        var postalRegionMsg = window.resources.properties.zipcodeMissingMessage + ' ' + c.postalLabel;
        $(baseObj.vars.POSTAL_ELEMENT, form).closest('.form-group').find('label').html(c.postalLabel);
        $(baseObj.vars.POSTAL_ELEMENT, form).closest('.form-group').find('input').attr('placeholder', c.postalLabel);
        $(baseObj.vars.POSTAL_ELEMENT, form).closest('.form-group').find('.form-control').attr('data-missing-error', postalRegionMsg);
        $(baseObj.vars.POSTAL_ELEMENT, form).val(address.postalCode);
        $(baseObj.vars.POSTAL_ELEMENT, form).closest('.form-group').parent().removeClass('d-none');
        if(window.resources.preferences.shipRocketEnable) {
            $(baseObj.vars.POSTAL_ELEMENT, form).trigger('change');
        }
    } else {
        $(constants.POSTAL_ELEMENT, form).val(address.postalCode);
        if(window.resources.preferences.shipRocketEnable) {
            $(constants.POSTAL_ELEMENT, form).trigger('change');
        }
    }

    // update country
    if (baseObj.vars && baseObj.vars.COUNTRY_ELEMENT) {
        $(baseObj.vars.COUNTRY_ELEMENT, form).val(address.country);
    } else {
        $(constants.COUNTRY_ELEMENT, form).val(address.country);
    }
    $('select[name$="_country"]').trigger('change');

    // update country code
    if (constants.COUNTRY_CODE_ELEMENT) {
        var countryCodes = window.CountriesCodes[address.country];
        var arrHtml = [];
        if (countryCodes) {
            Object.keys(countryCodes).forEach((countryPhoneNumCode, i) => {
                arrHtml.push('<option id="' + countryPhoneNumCode + '" value="' + countryPhoneNumCode + '">' + countryCodes[countryPhoneNumCode] + '</option>');
            });
            if(countryCodes.value){
                $(constants.COUNTRY_CODE_ELEMENT, form).closest('.form-group').parent().removeClass('d-none');
            }
            $(constants.COUNTRY_CODE_ELEMENT, form).val(countryCodes.value);
            $(constants.COUNTRY_CODE_ELEMENT, form).trigger('change');
        }
        if(countryCodes && window.resources.preferences.restrictedCountries.includes(address.country)){
            $(constants.COUNTRY_CODE_ELEMENT, form).closest('.form-group').parent().addClass('d-none');
        }
    }

    // update state
    if (baseObj.vars && baseObj.vars.STATE_ELEMENT) {
        var country = window.Countries[address.country];
        var stateRegionMsg = window.resources.properties.stateMissingMessage + ' ' + country.regionLabel;
        $(baseObj.vars.STATE_ELEMENT, form).closest('.form-group').find('label').html(country.regionLabel);
        $(baseObj.vars.STATE_ELEMENT, form).closest('.form-group').find('.form-control').attr('data-missing-error', stateRegionMsg);
        var arrHtml = [];
        Object.keys(country.regions).forEach((states, i) => {
            arrHtml.push('<option id="' + states + '" value="' + states + '">' + country.regions[states] + '</option>');
        });
        $(baseObj.vars.STATE_ELEMENT, form).html(arrHtml.join('')).removeAttr('disabled');
        if (address.stateCode in country.regions) {
            $(baseObj.vars.STATE_ELEMENT, form).attr('data-statecode', address.stateCode);
            $(baseObj.vars.STATE_ELEMENT, form).val(address.stateCode);
        }
        if(!window.resources.preferences.shipRocketEnable) {
            $(baseObj.vars.STATE_ELEMENT, form).trigger('change');
        }
    } else {
        $(constants.STATE_ELEMENT, form).attr('data-statecode', address.stateCode);
        $(constants.STATE_ELEMENT, form).val(address.stateCode);
        if(!window.resources.preferences.shipRocketEnable) {
            $(constants.STATE_ELEMENT, form).trigger('change');
        }
    }

    var stateFormAttr = $(baseObj.vars.ADDRESS1_ELEMENT).closest('form:visible').attr('id');
    if (arrHtml.length > 1) {
        $('#' + stateFormAttr).find("select[name$='_states_stateCode']").closest('.form-group').parent().removeClass('d-none');
    } else {
        $('#' + stateFormAttr).find("select[name$='_states_stateCode']").closest('.form-group').parent().addClass('d-none');
        if ($('.shippingState').closest('.form-group').parent().hasClass('d-none')) {
            $('.shippingState').attr('value', 'N/A');
        }
    }

    // change flag on google address suggestion
    var $countryForm = $('.country-flag-form:visible')
    if ($countryForm.length) {
        var countryVal = $countryForm.find('select').val();
        var flagImgSRC = 'https://flagsapi.com/' + countryVal + '/shiny/32.png';
        $countryForm.find('.country-flag').attr('src', flagImgSRC);
    }

    return;
}

function fillInAddress(autoComplete, form, baseObj) {
    // get the place details from the autocomplete object.
    var place = autoComplete.getPlace();

    // user entered the name of a Place that was not suggested and pressed the Enter key, or the Place Details request failed.
    if (!place.address_components) {
        window.alert('No details available for input: "' + place.name + '"');
        return;
    }

    var address = {};
    address.title = place.formatted_address;

    // get each component of the address from the place details
    for (var component of place.address_components) {
        var componentType = component.types[0];

        switch (componentType) {
            case 'street_number':
                address.address1 = component.long_name;
                break;
            case 'route':
                address.address1 = address.address1 ? address.address1 + ' ' + component.long_name : component.long_name;
                break;
            case 'sublocality_level_1':
                address.address2 = component.long_name;
                break;
            case 'locality':
                address.city = component.long_name;
                break;
            case 'postal_town':
                address.city = component.long_name;
                break;
            case 'country':
                address.country = component.short_name;
                break;
            case 'postal_code':
                address.postalCode = component.long_name;
                break;
            case 'administrative_area_level_1':
                address.stateCode = component.short_name;
                break;
            case 'administrative_area_level_2':
                address.stateCode1 = component.short_name;
                break;
        }
    }

    // fill-in the corresponding field on the form
    if (baseObj.methods && baseObj.methods.updateAddress) {
        baseObj.methods.updateAddress(address, form, baseObj);
    } else {
        updateAddress(address, form, baseObj);
    }
}

function initAutocomplete(form, baseObj) {
    var autoPopulateElement = $(constants.ADDRESS_AUTOPOPULATE_ELEMENT, form);
    if (baseObj.vars && baseObj.vars.ADDRESS_AUTOPOPULATE_ELEMENT) {
        autoPopulateElement = $(baseObj.vars.ADDRESS_AUTOPOPULATE_ELEMENT, form);
    }

    var countries = '';
    if (baseObj.methods && baseObj.methods.getCountries) {
        countries = baseObj.methods.getCountries(form, baseObj);
    } else {
        countries = getCountries(form, baseObj);
    }

    // create the autocomplete object, restricting the search predictions to
    var autoComplete = new google.maps.places.Autocomplete(autoPopulateElement[0], {
        fields: ['address_components', 'formatted_address'],
        types: ['address'],
        setComponentRestrictions: {
            country: countries
        }
    });

    // when the user selects an address from the drop-down, populate the address fields in the form
    autoComplete.addListener('place_changed', function () {
        if (baseObj.methods && baseObj.methods.fillInAddress) {
            baseObj.methods.fillInAddress(autoComplete, form, baseObj);
        } else {
            fillInAddress(autoComplete, form, baseObj);
        }
    });
}

// shipping address autocomplete
function shippingAddressAutocomplete(baseObj) {
    var isEnabled = constants.SHIPPING_ADDRESS_AUTOCOMPLETE_ENABLED;
    var shippingForm = $(constants.SHIPPING_ADDRESS_FORM);

    if (baseObj.vars && baseObj.vars.SHIPPING_ADDRESS_FORM) {
        shippingForm = $(baseObj.vars.SHIPPING_ADDRESS_FORM);
    }

    if (shippingForm.length && isEnabled) {
        shippingForm.toArray().forEach(form => {
            var COUNTRY_ELEMENT = (baseObj.vars && baseObj.vars.COUNTRY_ELEMENT) ? baseObj.vars.COUNTRY_ELEMENT : constants.COUNTRY_ELEMENT;

            if (baseObj.methods && baseObj.methods.initAutocomplete) {
                baseObj.methods.initAutocomplete(form, baseObj);

                // address suggestions should be dispalyed based on country selected
                $(COUNTRY_ELEMENT, form)[0].addEventListener('change', () => {
                    baseObj.methods.initAutocomplete(form, baseObj);
                });
            } else {
                initAutocomplete(form, baseObj);

                // address suggestions should be dispalyed based on country selected
                $(COUNTRY_ELEMENT, form)[0].addEventListener('change', () => {
                    initAutocomplete(form, baseObj);
                });
            }
        });
    }
}

// billing address autocomplete
function billingAddressAutocomplete(baseObj) {
    var isEnabled = constants.BILLING_ADDRESS_AUTOCOMPLETE_ENABLED;
    var billingForm = $(constants.BILLING_ADDRESS_FORM);

    if (baseObj.vars && baseObj.vars.BILLING_ADDRESS_FORM) {
        billingForm = $(baseObj.vars.BILLING_ADDRESS_FORM);
    }

    if (billingForm.length && isEnabled) {
        billingForm.toArray().forEach(form => {
            var COUNTRY_ELEMENT = (baseObj.vars && baseObj.vars.COUNTRY_ELEMENT) ? baseObj.vars.COUNTRY_ELEMENT : constants.COUNTRY_ELEMENT;

            if (baseObj.methods && baseObj.methods.initAutocomplete) {
                baseObj.methods.initAutocomplete(form, baseObj);

                // address suggestions should be dispalyed based on country selected
                $(COUNTRY_ELEMENT, form)[0].addEventListener('change', () => {
                    baseObj.methods.initAutocomplete(form, baseObj);
                });
            } else {
                initAutocomplete(form, baseObj);

                // address suggestions should be dispalyed based on country selected
                $(COUNTRY_ELEMENT, form)[0].addEventListener('change', () => {
                    initAutocomplete(form, baseObj);
                });
            }
        });
    }
}

// account address autocomplete
function accountAddressAutocomplete(baseObj) {
    var isEnabled = constants.ACCOUNT_ADDRESS_AUTOCOMPLETE_ENABLED;
    var accountAddressForm = $(constants.ACCOUNT_ADDRESS_FORM);

    if (baseObj.vars && baseObj.vars.ACCOUNT_ADDRESS_FORM) {
        accountAddressForm = $(baseObj.vars.ACCOUNT_ADDRESS_FORM);
    }

    if (accountAddressForm.length && isEnabled) {
        accountAddressForm.toArray().forEach(form => {
            var COUNTRY_ELEMENT = (baseObj.vars && baseObj.vars.COUNTRY_ELEMENT) ? baseObj.vars.COUNTRY_ELEMENT : constants.COUNTRY_ELEMENT;

            if (baseObj.methods && baseObj.methods.initAutocomplete) {
                baseObj.methods.initAutocomplete(form, baseObj);

                // address suggestions should be dispalyed based on country selected
                $(COUNTRY_ELEMENT, form)[0].addEventListener('change', () => {
                    baseObj.methods.initAutocomplete(form, baseObj);
                });
            } else {
                initAutocomplete(form, baseObj);

                // address suggestions should be dispalyed based on country selected
                $(COUNTRY_ELEMENT, form)[0].addEventListener('change', () => {
                    initAutocomplete(form, baseObj);
                });
            }
        });
    }
}

// payment address autocomplete
function paymentAddressAutocomplete(baseObj) {
    var isEnabled = constants.PAYMENT_ADDRESS_AUTOCOMPLETE_ENABLED;
    var paymentAddressForm = $(constants.PAYMENT_ADDRESS_FORM);

    if (baseObj.vars && baseObj.vars.PAYMENT_ADDRESS_FORM) {
        paymentAddressForm = $(baseObj.vars.PAYMENT_ADDRESS_FORM);
    }

    if (paymentAddressForm.length && isEnabled) {
        paymentAddressForm.toArray().forEach(form => {
            var COUNTRY_ELEMENT = (baseObj.vars && baseObj.vars.COUNTRY_ELEMENT) ? baseObj.vars.COUNTRY_ELEMENT : constants.COUNTRY_ELEMENT;

            if (baseObj.methods && baseObj.methods.initAutocomplete) {
                baseObj.methods.initAutocomplete(form, baseObj);

                // address suggestions should be dispalyed based on country selected
                $(COUNTRY_ELEMENT, form)[0].addEventListener('change', () => {
                    baseObj.methods.initAutocomplete(form, baseObj);
                });
            } else {
                initAutocomplete(form, baseObj);

                // address suggestions should be dispalyed based on country selected
                $(COUNTRY_ELEMENT, form)[0].addEventListener('change', () => {
                    initAutocomplete(form, baseObj);
                });
            }
        });
    }
}

module.exports = {
    vars: constants,

    methods: {
        getCountries: getCountries,
        updateAddress: updateAddress,
        initAutocomplete: initAutocomplete,
        fillInAddress: fillInAddress,
        shippingAddressAutocomplete: shippingAddressAutocomplete,
        billingAddressAutocomplete: billingAddressAutocomplete,
        accountAddressAutocomplete: accountAddressAutocomplete,
        paymentAddressAutocomplete: paymentAddressAutocomplete
    },

    init: function () {
        var baseObj = this;

        // shipping address autocomplete
        if (baseObj.methods && baseObj.methods.shippingAddressAutocomplete) {
            baseObj.methods.shippingAddressAutocomplete(baseObj);
        } else {
            shippingAddressAutocomplete(baseObj);
        }

        // billing address autocomplete
        if (baseObj.methods && baseObj.methods.billingAddressAutocomplete) {
            baseObj.methods.billingAddressAutocomplete(baseObj);
        } else {
            billingAddressAutocomplete(baseObj);
        }

        // account address autocomplete
        if (baseObj.methods && baseObj.methods.accountAddressAutocomplete) {
            baseObj.methods.accountAddressAutocomplete(baseObj);
        } else {
            accountAddressAutocomplete(baseObj);
        }

        // payment address autocomplete
        if (baseObj.methods && baseObj.methods.paymentAddressAutocomplete) {
            baseObj.methods.paymentAddressAutocomplete(baseObj);
        } else {
            paymentAddressAutocomplete(baseObj);
        }
    }
};

