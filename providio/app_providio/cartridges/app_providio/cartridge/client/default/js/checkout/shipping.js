'use strict';

/**
 * TODO:
 *
 * This is the only place where overriding code is allowed.
 * Any custom logic or code related to checkout should be written in customCheckout.js.
 *
 */

var base = require('base/checkout/shipping');
var formHelpers = require('./formErrors');
var addressHelpers = require('base/checkout/address');
var scrollAnimate = require('base/components/scrollAnimate');

//* *************************** Start Cybersource **************************************************
if (window.resources.preferences.paymentProvider == 'cybersource' && window.resources.preferences.bnplProvider != 'affirm') {
    base.methods.shippingFormResponse = function (defer, data) {
        var isMultiShip = $('#checkout-main').hasClass('multi-ship');
        var formSelector = isMultiShip
            ? '.multi-shipping .active form'
            : '.single-shipping form';

        // highlight fields with errors
        if (data.error) {
            if (data.fieldErrors.length) {
                data.fieldErrors.forEach(function (error) {
                    if (Object.keys(error).length) {
                        formHelpers.loadFormErrors(formSelector, error);
                    }
                });
                defer.reject(data);
            }

            if (data.cartError) {
                window.location.href = data.redirectUrl;
                defer.reject();
            }
        } else if (data.taxError) {
            $('.error-message').css({ display: 'block', 'margin-top': '0' });
            var errorPara = $('.error-message-text');
            if (errorPara.length > 0) {
                errorPara[0].innerText = data.taxErrorMsg;
            }
            defer.reject();
        } else if (window.resources.preferences.isGiftCertEnabled && (data.orderIsPaid || data.orderPaidWithGC)) {
            var priceTotal = data.order.priceTotal;
            $('.gift-certificate-total').text('-' + priceTotal);
            $('.js-payment-options').addClass('d-none');
            if ($('.GCaccordion').length > 0) {
                $('.GCaccordion .collapse').addClass('show');
                $('.GCaccordion .btn-link').removeClass('collapsed');
            }
            $('body').trigger('checkout:updateCheckoutViewGC', {
                order: data.order,
                customer: data.customer
            });
            scrollAnimate($('.payment-form'));
            defer.resolve(data);
        } else {
            // Populate the Address Summary
            $('body').trigger(
                'checkout:updateCheckoutView',
                { order: data.order, customer: data.customer, options: data.options, storePickupID: data.storePickupID }
            );
            scrollAnimate($('.payment-form'));
            defer.resolve(data);
        }
    };

    base.editShippingSummary = function () {
        $('.shipping-summary .edit-button').on('click', function () {
            $('#checkout-main[data-checkout-stage = "shipping"]').find('button.submit-payment').attr('id', 'showSubmitPayment');
            if ($('.js_braintree_getOrderInfoUrl').length == 0) {
                var getOrderInfoUrl = '<input type="hidden" class="js_braintree_getOrderInfoUrl custom_js_braintree_getOrderInfoUrl" value="" />';
                $('.card.shipping').append(getOrderInfoUrl);
            }
        });

        $('.submit-payment').on('click', function () {
            $('input.js_braintree_getOrderInfoUrl.custom_js_braintree_getOrderInfoUrl').remove();
        });
    };
}
/**

 * Update list of available shipping methods whenever user modifies shipping address details.

 * @param {jQuery} $shippingForm - current shipping form

 */
base.methods.updateShippingMethodList = function ($shippingForm) {
    // delay for autocomplete!
    setTimeout(function () {
        var $shippingMethodList = $shippingForm.find('.shipping-method-list');
        var urlParams = addressHelpers.methods.getAddressFieldsFromUI($shippingForm);
        var shipmentUUID = $shippingForm.find('[name=shipmentUUID]').val();
        var url = $shippingMethodList.data('actionUrl');
        urlParams.shipmentUUID = shipmentUUID;

        var stateSelect = $('select[name$=_stateCode],input[name$=_stateCode]', $shippingForm).val();
        var prevStateCode = $('select[name$=_stateCode],input[name$=_stateCode]', $shippingForm).attr('selected-state');
        if ((stateSelect === '' || stateSelect == null || stateSelect.trim() === '') && (prevStateCode != null && prevStateCode.trim() !== '' && prevStateCode.trim() !== 'null' && prevStateCode.trim() !== 'N/A')) {
            urlParams.stateCode = prevStateCode;
        }

        $('body').trigger('checkout:disableButton', '.next-step-button button');
        $shippingMethodList.spinner().start();
        $('.shipping-content').css('pointer-events', 'none');
        $.ajax({
            url: url,
            type: 'post',
            dataType: 'json',
            data: urlParams,
            success: function (data) {
                if (data.error) {
                    window.location.href = data.redirectUrl;
                } else {
                    var paymentOptions = !!($('.js-payment-options') && $('.js-payment-options').length > 0);
                    if (window.resources.preferences.isGiftCertEnabled && (data.order.orderIsPaid || data.order.orderPartiallyPaidWithGC) && !paymentOptions) {
                        $('body').trigger('checkout:updateCheckoutViewGC', {
                            order: data.order,
                            customer: data.customer
                        });
                    } else {
                        $('body').trigger('checkout:updateCheckoutView', {
                            order: data.order,
                            customer: data.customer,
                            options: {
                                keepOpen: true
                            },
                            storePickupID: data.storePickupID
                        });
                    }
                    $shippingMethodList.spinner().stop();
                    $('.shipping-content').css('pointer-events', 'unset');
                }
            }
        });
    }, 300);
};

/* Calling shipping methods for single shipping. */

base.updateShippingList = function () {
    var baseObj = this;
    if(!window.resources.preferences.shipRocketEnable) {
        $('select[name$="shippingAddress_addressFields_states_stateCode"]').on('change', function (e) {
            if (!$('#checkout-main').hasClass('multi-ship')) {
                if (baseObj.methods && baseObj.methods.updateShippingMethodList) {
                    baseObj.methods.updateShippingMethodList($(e.currentTarget.form));
                } else {
                    updateShippingMethodList($(e.currentTarget.form));
                }
            }
        });
    }
};

// **************************** Other payment providers except Cybersource **************************************************
// ****************************  This function extended to handle the checkout flow normally whenever user came back to shipping stage and clicks on next stage button after fully reedemed total order amount using GC **************************************************
if (window.resources.preferences.paymentProvider !== 'cybersource') {
    base.methods.shippingFormResponse = function (defer, data) {
        var isMultiShip = $('#checkout-main').hasClass('multi-ship');
        var formSelector = isMultiShip
            ? '.multi-shipping .active form'
            : '.single-shipping form';

        // highlight fields with errors
        if (data.error) {
            if (data.fieldErrors.length) {
                data.fieldErrors.forEach(function (error) {
                    if (Object.keys(error).length) {
                        formHelpers.loadFormErrors(formSelector, error);
                    }
                });
                defer.reject(data);
            }

            if (data.serverErrors && data.serverErrors.length) {
                $.each(data.serverErrors, function (index, element) {
                    base.methods.createErrorNotification(element);
                });

                defer.reject(data);
            }

            if (data.cartError) {
                window.location.href = data.redirectUrl;
                defer.reject();
            }
        } else if (window.resources.preferences.isGiftCertEnabled && (data.orderIsPaid || data.orderPaidWithGC)) {
            var priceTotal = data.order.priceTotal;
            $('.gift-certificate-total').text('-' + priceTotal);
            $('.js-payment-options').addClass('d-none');
            if ($('.GCaccordion').length > 0) {
                $('.GCaccordion .collapse').addClass('show');
                $('.GCaccordion .btn-link').removeClass('collapsed');
            }
            $('body').trigger('checkout:updateCheckoutViewGC', {
                order: data.order,
                customer: data.customer
            });
            scrollAnimate($('.payment-form'));
            defer.resolve(data);
        } else {
            // Populate the Address Summary
            $('body').trigger(
                'checkout:updateCheckoutView',
                { order: data.order, customer: data.customer, options: data.options,storePickupID: data.storePickupID }
            );
            scrollAnimate($('.payment-form'));
            var tempState = $('.shippingCountry option:selected').val();
            defer.resolve(data);
            $('.shippingCountry').val(tempState).trigger('change');
        }
    };
}

base.methods.updateShippingMethods = function (shipping, storePickupID) {
    var uuidEl = $('input[value=' + shipping.UUID + ']');
    if (uuidEl && uuidEl.length > 0) {
        $.each(uuidEl, function (shipmentIndex, el) {
            var form = el.form;
            if (!form) return;

            var $shippingMethodList = $('.shipping-method-list', form);

            if ($shippingMethodList && $shippingMethodList.length > 0) {
                $shippingMethodList.empty();
                var shippingMethods = shipping.applicableShippingMethods;
                var selected = shipping.selectedShippingMethod || {};
                var shippingMethodFormID = form.name + '_shippingAddress_shippingMethodID';
                //
                // Create the new rows for each shipping method
                //
                $.each(shippingMethods, function (methodIndex, shippingMethod) {
                    if ((shipping.selectedShippingMethod.ID == storePickupID && shippingMethod.ID == storePickupID)
                        || (shipping.selectedShippingMethod.ID != storePickupID && shippingMethod.ID != storePickupID)) { // display pickupInStore shipping method only if it is selected else display other shipping methods than pickupInStore if pickupInStore is not selected
                        var tmpl = $('#shipping-method-template').clone();
                        var lineItemUUIDPart = '';

                        if ($(el).parents('.multi-shipping').length) {
                            lineItemUUIDPart = '-' + shipping.productLineItems.items[0].UUID;
                        }

                        // set input
                        $('input', tmpl)
                            .prop('id', 'shippingMethod-' + shippingMethod.ID + '-' + shipping.UUID + lineItemUUIDPart)
                            .prop('name', shippingMethodFormID)
                            .prop('value', shippingMethod.ID)
                            .attr('checked', shippingMethod.ID === selected.ID);

                        $('label', tmpl)
                            .prop('for', 'shippingMethod-' + shippingMethod.ID + '-' + shipping.UUID + lineItemUUIDPart);
                        // set shipping method name
                        $('.display-name', tmpl).text(shippingMethod.displayName);
                        // set or hide arrival time
                        if (shippingMethod.estimatedArrivalTime) {
                            $('.arrival-time', tmpl)
                                .text('(' + shippingMethod.estimatedArrivalTime + ')')
                                .show();
                        }
                        // set shipping cost
                        $('.shipping-cost', tmpl).text(shippingMethod.shippingCost);
                        $shippingMethodList.append(tmpl.html());
                    }
                });
            }
        });
    }

    $('body').trigger('shipping:updateShippingMethods', { shipping: shipping, storePickupID: storePickupID });
};

base.methods.updateShippingInformation = function (shipping, order, customer, options, storePickupID) {
    // First copy over shipmentUUIDs from response, to each PLI form
    order.shipping.forEach(function (aShipping) {
        aShipping.productLineItems.items.forEach(function (productLineItem) {
            base.methods.updateProductLineItemShipmentUUIDs(productLineItem, aShipping);
        });
    });

    // Now update shipping information, based on those associations
    base.methods.updateShippingMethods(shipping,storePickupID);
    base.methods.updateShippingAddressFormValues(shipping);
    base.methods.updateShippingSummaryInformation(shipping, order);

    // And update the PLI-based summary information as well
    shipping.productLineItems.items.forEach(function (productLineItem) {
        base.methods.updateShippingAddressSelector(productLineItem, shipping, order, customer, storePickupID);
        base.methods.updatePLIShippingSummaryInformation(productLineItem, shipping, order, options);
    });

    $('body').trigger('shipping:updateShippingInformation', {
        order: order,
        shipping: shipping,
        customer: customer,
        options: options,
        storePickupID: storePickupID
    });
};

base.methods.updateShippingAddressSelector = function (productLineItem, shipping, order, customer, storePickupID) {
    var uuidEl = $('input[value=' + productLineItem.UUID + ']');
    var shippings = order.shipping;

    var form;
    var $shippingAddressSelector;
    var hasSelectedAddress = false;

    if (uuidEl && uuidEl.length > 0) {
        form = uuidEl[0].form;
        $shippingAddressSelector = $('.addressSelector', form);
    }

    if ($shippingAddressSelector && $shippingAddressSelector.length === 1) {
        $shippingAddressSelector.empty();
        // Add New Address option
        $shippingAddressSelector.append(addressHelpers.methods.optionValueForAddress(
            null,
            false,
            order
        ));

        if (customer.addresses && customer.addresses.length > 0) {
            $shippingAddressSelector.append(addressHelpers.methods.optionValueForAddress(
                order.resources.accountAddresses,
                false,
                order
            ));

            customer.addresses.forEach(function (address) {
                var isSelected = shipping.matchingAddressId === address.ID;
                $shippingAddressSelector.append(
                    addressHelpers.methods.optionValueForAddress(
                        { UUID: 'ab_' + address.ID, shippingAddress: address },
                        isSelected,
                        order
                    )
                );
            });
        }
        // Separator -
        $shippingAddressSelector.append(addressHelpers.methods.optionValueForAddress(order.resources.shippingAddresses, false, order, { className: 'multi-shipping' }));
        shippings.forEach(function (aShipping) {
            if (!aShipping.selectedShippingMethod || (aShipping.selectedShippingMethod && aShipping.selectedShippingMethod.ID != storePickupID)) {
                var isSelected = shipping.UUID === aShipping.UUID;
                hasSelectedAddress = hasSelectedAddress || isSelected;
                var addressOption = addressHelpers.methods.optionValueForAddress(
                    aShipping,
                    isSelected,
                    order,
                    { className: 'multi-shipping' }
                );

                var newAddress = addressOption.html() === order.resources.addNewAddress;
                var matchingUUID = aShipping.UUID === shipping.UUID;
                if ((newAddress && matchingUUID) || (!newAddress && matchingUUID) || (!newAddress && !matchingUUID)) {
                    $shippingAddressSelector.append(addressOption);
                }
                if (newAddress && !matchingUUID) {
                    $(addressOption[0]).remove();
                }
            }
        });
    }

    if (!hasSelectedAddress) {
        // show
        $(form).addClass('hide-details');
    } else {
        $(form).removeClass('hide-details');
    }

    $('body').trigger('shipping:updateShippingAddressSelector', {
        productLineItem: productLineItem,
        shipping: shipping,
        order: order,
        customer: customer,
        storePickupID: storePickupID
    });
};

/**
 * Does Ajax call to select shipping method
 * @param {string} url - string representation of endpoint URL
 * @param {Object} urlParams - url params
 * @param {Object} el - element that triggered this call
 */
base.methods.selectShippingMethodAjax = function (url, urlParams, el) {
    $.spinner().start();
    $('body').trigger('checkout:beforeShippingMethodSelected');
    $.ajax({
            url: url,
            type: 'post',
            dataType: 'json',
            data: urlParams
        })
        .done(function (data) {
            if (data.error) {
                window.location.href = data.redirectUrl;
            } else {
                $('body').trigger(
                    'checkout:updateCheckoutView', {
                        order: data.order,
                        customer: data.customer,
                        storePickupID: data.storePickupID,
                        options: {
                            keepOpen: true
                        },
                        urlParams: urlParams
                    }
                );
                $('body').trigger(
                    'checkout:postUpdateCheckoutView', {
                        el: el
                    }
                );
            }
            $('body').trigger('checkout:shippingMethodSelected', data);
            $.spinner().stop();
        })
        .fail(function () {
            $.spinner().stop();
        });
};

base.selectMultiShipAddress = function () {
    var baseObj = this;

    $('.multi-shipping .addressSelector').on('change', function () {
        var form = $(this).closest('form');
        var selectedOption = $('option:selected', this);
        var attrs = selectedOption.data();
        var shipmentUUID = selectedOption[0].value;
        var originalUUID = $('input[name=shipmentUUID]', form).val();
        var pliUUID = $('input[name=productLineItemUUID]', form).val();
        var createNewShipmentScoped = baseObj.methods && baseObj.methods.createNewShipment ? baseObj.methods.createNewShipment : createNewShipment;

        var element;
        Object.keys(attrs).forEach(function (attr) {
            if (attr === 'isGift') {
                $('[name$=' + attr + ']', form).prop('checked', attrs[attr]);
                $('[name$=' + attr + ']', form).trigger('change');
            } else {
                element = attr === 'countryCode' ? 'country' : attr;
                $('[name$=' + element + ']', form).val(attrs[attr]);
                $('[name$=' + element + ']', form).trigger('change');
            }
        });

        if (shipmentUUID === 'new' && pliUUID) {
            var createShipmentUrl = $(this).attr('data-create-shipment-url');
            createNewShipmentScoped(createShipmentUrl, { productLineItemUUID: pliUUID })
                .done(function (response) {
                    $.spinner().stop();
                    if (response.error) {
                        if (response.redirectUrl) {
                            window.location.href = response.redirectUrl;
                        }
                        return;
                    }

                    $('body').trigger(
                        'checkout:updateCheckoutView',
                        {
                            order: response.order,
                            customer: response.customer,
                            options: { keepOpen: true }
                        }
                    );

                    $(form).attr('data-address-mode', 'new');
                    var countruSelectEle = $('.shippingCountry:visible');
                    if (countruSelectEle.val() == '') {
                        var defaultCountry = $('.shippingCountry').val() || window.Countries.defaultCountry;
                        $.each(countruSelectEle.find('option'), function (index, optionElement) {
                            if (optionElement.id == defaultCountry) {
                                $(optionElement).prop('selected', true);
                                $(optionElement).trigger('change');
                            }
                        });
                    }
                })
                .fail(function () {
                    $.spinner().stop();
                });
        } else if (shipmentUUID === originalUUID) {
            $('select[name$=stateCode]', form).trigger('change');
            $(form).attr('data-address-mode', 'shipment');
        } else if (shipmentUUID.indexOf('ab_') === 0) {
            var url = $(form).attr('action');
            var serializedData = $(form).serialize();
            createNewShipmentScoped(url, serializedData)
                .done(function (response) {
                    $.spinner().stop();
                    if (response.error) {
                        if (response.redirectUrl) {
                            window.location.href = response.redirectUrl;
                        }
                        return;
                    }

                    $('body').trigger(
                        'checkout:updateCheckoutView',
                        {
                            order: response.order,
                            customer: response.customer,
                            options: { keepOpen: true }
                        }
                    );

                    $(form).attr('data-address-mode', 'customer');
                    var $rootEl = $(form).closest('.shipping-content');
                    base.methods.editMultiShipAddress($rootEl);
                })
                .fail(function () {
                    $.spinner().stop();
                });
        } else {
            var updatePLIShipmentUrl = $(form).attr('action');
            var serializedAddress = $(form).serialize();
            createNewShipmentScoped(updatePLIShipmentUrl, serializedAddress)
                .done(function (response) {
                    $.spinner().stop();
                    if (response.error) {
                        if (response.redirectUrl) {
                            window.location.href = response.redirectUrl;
                        }
                        return;
                    }

                    $('body').trigger(
                        'checkout:updateCheckoutView',
                        {
                            order: response.order,
                            customer: response.customer,
                            options: { keepOpen: true }
                        }
                    );

                    $(form).attr('data-address-mode', 'edit');
                })
                .fail(function () {
                    $.spinner().stop();
                });
        }
    });

    $('.btn-enter-multi-ship').on('click', function (e) {
        // Handling Postal Code Field for multishipping
        var isMultiShip = $('#checkout-main').hasClass('multi-ship');
        var formSelector = isMultiShip
            ? $('.multi-shipping .shipping-form')
            : $('.single-shipping .shipping-form');
        var selectedCountryCode = formSelector && formSelector.find('.shippingCountry option:selected').length
            ? formSelector.find('.shippingCountry option:selected').attr('id')
            : null;
        var postalCodeExcludedCountries = window.resources.preferences.postalCodeHideCountries;
        var countryMatch = postalCodeExcludedCountries.includes(selectedCountryCode, 0);
        if (countryMatch) {
            $(formSelector).find("input[name$='_postalCode']").closest('.form-group').parent()
                .addClass('d-none');
            // Set postal code field value as 'N/A' to skip the FrontEnd validation.
            $(formSelector).find("input[name$='_postalCode']").val('N/A');
        } else {
            $(formSelector).find("input[name$='_postalCode']").closest('.form-group').parent()
                .removeClass('d-none');
        }
        // *handle-multicountries - remove mask as ph format changes for differnt country
        var disableMasking = $('input[type=tel]').attr('data-disableMasking');
        if (disableMasking && (disableMasking == 'true' || $('select[name$="_country"]:visible').val() !== 'US')) {
            $('input[type=tel]').inputmask('remove');
        } else {
            $('input[type=tel]').inputmask('(999)-999-9999');
        }
    });
};

module.exports = base;
