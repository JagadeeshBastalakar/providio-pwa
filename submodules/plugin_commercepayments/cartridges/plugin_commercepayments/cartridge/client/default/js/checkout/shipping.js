'use strict';

/**
 * TODO:
 *
 * This is the only place where overriding code is allowed.
 * Any custom logic or code related to checkout should be written in customCheckout.js.
 *
 */

var base = require('base/checkout/shipping');
var baseFormHelpers = require('base/checkout/formErrors');

base.methods.updateShippingMethods = function (shipping) {
    var isMultiShip = $('#checkout-main').hasClass('multi-ship');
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
                    /*
                    * This condtion is used to display shipping method based on selection of shipping type (Delivery to Address and In-store pickup)
                    * Here the '005' is the shipping method ID for In-store pickup
                    */
                    if ((shipping.selectedShippingMethod.ID == '005' && shippingMethod.ID == '005') ||
                        (shipping.selectedShippingMethod.ID != '005' && shippingMethod.ID != '005')) {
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

    $('body').trigger('shipping:updateShippingMethods', { shipping: shipping });
    if(isMultiShip){
        $('.submit-shipping').attr("disabled", true);
    }
}

/*
* updateShippingMethods() function is overridden for a condition in this file
* As the updateShipping methods funtion is called in updateShippingInformation() function
* hence updateShippingInformation is calling function it is also overrriden
*/
base.methods.updateShippingInformation = function(shipping, order, customer, options) {
    // First copy over shipmentUUIDs from response, to each PLI form
    order.shipping.forEach(function (aShipping) {
        aShipping.productLineItems.items.forEach(function (productLineItem) {
            base.methods.updateProductLineItemShipmentUUIDs(productLineItem, aShipping);
        });
    });

    // Now update shipping information, based on those associations
    base.methods.updateShippingMethods(shipping);
    base.methods.updateShippingAddressFormValues(shipping);
    base.methods.updateShippingSummaryInformation(shipping, order);

    // And update the PLI-based summary information as well
    shipping.productLineItems.items.forEach(function (productLineItem) {
        base.methods.updateShippingAddressSelector(productLineItem, shipping, order, customer);
        base.methods.updatePLIShippingSummaryInformation(productLineItem, shipping, order, options);
    });

    $('body').trigger('shipping:updateShippingInformation', {
        order: order,
        shipping: shipping,
        customer: customer,
        options: options
    });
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
                            }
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

    $('select[name$="shippingAddress_addressFields_states_stateCode"]').on('change', function (e) {
        if (!$('#checkout-main').hasClass('multi-ship')) {
            if (baseObj.methods && baseObj.methods.updateShippingMethodList) {
                baseObj.methods.updateShippingMethodList($(e.currentTarget.form));
            } else {
                updateShippingMethodList($(e.currentTarget.form));
            }
        }
    });
};

base.saveMultiShipInfo = function () {
    $('.btn-save-multi-ship').on('click', function (e) {
        e.preventDefault();

        // Save address to checkoutAddressBook
        var form = $(this).closest('form');
        var $rootEl = $(this).closest('.shipping-content');
        var data = $(form).serialize();
        var url = $(form).attr('action');

        var checkedShippingMethod = $('input[name=dwfrm_shipping_shippingAddress_shippingMethodID]:checked', form);
        var isStorePickUpMethod = checkedShippingMethod.attr('data-pickup');
        var storeId = $("input[name='storeId']", form).val();
        var errorMsg = 'Before you can continue to the next step, you must select a store.';

        if (isStorePickUpMethod === 'true' && (storeId === undefined)) {
            base.methods.createErrorNotification(errorMsg);
        } else {
            $rootEl.spinner().start();
            $.ajax({
                url: url,
                type: 'post',
                dataType: 'json',
                data: data
            })
                .done(function (response) {
                    baseFormHelpers.clearPreviousErrors(form);
                    if (response.error) {
                        if (response.fieldErrors && response.fieldErrors.length) {
                            response.fieldErrors.forEach(function (error) {
                                if (Object.keys(error).length) {
                                    baseFormHelpers.loadFormErrors(form, error);
                                }
                            });
                        } else if (response.serverErrors && response.serverErrors.length) {
                            $.each(response.serverErrors, function (index, element) {
                                base.methods.createErrorNotification(element);
                            });
                        }
                    } else {
                    // Update UI from response
                        $('body').trigger(
                            'checkout:updateCheckoutView',
                            {
                                order: response.order,
                                customer: response.customer
                            }
                        );

                        base.methods.viewMultishipAddress($rootEl);
                        $('.submit-shipping').attr("disabled", false);
                    }

                    if (response.order && response.order.shippable) {
                        $('button.submit-shipping').attr('disabled', null);
                    }

                    $rootEl.spinner().stop();
                })
                .fail(function (err) {
                    if (err.responseJSON.redirectUrl) {
                        window.location.href = err.responseJSON.redirectUrl;
                    }

                    $rootEl.spinner().stop();
                });
        }
        return false;
    });
};

base.cancelMultiShipAddress = function () {
    var baseObj = this;

    $('.btn-cancel-multi-ship-address').on('click', function (e) {
        e.preventDefault();

        var form = $(this).closest('form');
        var $rootEl = $(this).closest('.shipping-content');
        var restoreState = $rootEl.data('saved-state');

        // Should clear out changes / restore previous state
        if (restoreState) {
            var restoreStateObj = JSON.parse(restoreState);
            var originalStateCode = restoreStateObj.shippingAddress.stateCode;
            var stateCode = $('[name$=_stateCode]', form).val();

            if (baseObj.methods && baseObj.methods.updateShippingAddressFormValues) {
                baseObj.methods.updateShippingAddressFormValues(restoreStateObj);
            } else {
                base.methods.updateShippingAddressFormValues(restoreStateObj);
            }

            if (stateCode !== originalStateCode) {
                $('[data-action=save]', form).trigger('click');
            } else {
                $(form).attr('data-address-mode', 'edit');
                if (baseObj.methods && baseObj.methods.editMultiShipAddress) {
                    baseObj.methods.editMultiShipAddress($rootEl);
                } else {
                    editMultiShipAddress($rootEl);
                }
            }
            $('.submit-shipping').attr("disabled", false);
        }

        return false;
    });
}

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

                    $('body').trigger('checkout:updateCheckoutView',
                        {
                            order: response.order,
                            customer: response.customer,
                            options: { keepOpen: true }
                        }
                    );

                    $(form).attr('data-address-mode', 'new');
                    var countruSelectEle = $('.shippingCountry:visible');
                    if(countruSelectEle.val() == '') {
                        var defaultCountry = $('.shippingCountry').val() || window.Countries.defaultCountry;
                        $.each(countruSelectEle.find('option'), function (index, optionElement) {
                            if(optionElement.id == defaultCountry) {
                                $(optionElement).prop('selected', true);
                                $(optionElement).trigger('change');
                                return;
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

                    $('body').trigger('checkout:updateCheckoutView',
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

                    $('body').trigger('checkout:updateCheckoutView',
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
}

module.exports = base;
