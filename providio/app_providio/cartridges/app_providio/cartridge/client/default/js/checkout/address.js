'use strict';

/**
 * TODO:
 *
 * This is the only place where overriding code is allowed.
 * Any custom logic or code related to checkout should be written in customCheckout.js.
 *
 */

var base = require('base/checkout/address');

/**
 * Populate the Billing Address Summary View
 * @param {string} parentSelector - the top level DOM selector for a unique address summary
 * @param {Object} address - the address data
 */
base.methods.populateAddressSummary = function (parentSelector, address) {
    $.each(address, function (attr) {
        var val = address[attr];
         // Check if countryCode is an object and get the value
         if (attr === 'countryCode' && typeof val === 'object' && val !== null) {
            val = val.value; // Get the 'value' key from the countryCode object
        }
        if (['postalCode', 'stateCode'].includes(attr)) {
            val = (val === 'N/A') ? false : val;
        }
        $('.' + attr, parentSelector).text(val || '');
    });

    // Hiding state in shipping summary if it contains 'N/A'
    if ($('.ship-to-st').text().trim().startsWith('N/A')) {
        $('.ship-to-st').addClass('d-none');
    } else {
        $('.ship-to-st').removeClass('d-none');
    }
    // Hiding postal code if it is N/A
    if ($('.ship-to-zip').text().trim().startsWith('N/A')) {
        $('.ship-to-zip').addClass('d-none');
    } else {
        $('.ship-to-zip').removeClass('d-none');
    }
}

base.addNewAddress = function () {
    $('.btn-add-new').on('click', function () {
        var $el = $(this);
        if ($el.parents('#dwfrm_billing').length > 0) {
            // Handle billing address case
            $('body').trigger('checkout:clearBillingForm');
            var $option = $($el.parents('form').find('.addressSelector option')[0]);
            $option.attr('value', 'new');
            var $newTitle = $('#dwfrm_billing input[name=localizedNewAddressTitle]').val();
            $option.text($newTitle);
            $option.prop('selected', 'selected');
            $el.parents('[data-address-mode]').attr('data-address-mode', 'new');
            $('body').trigger('update:billingdefaultcountry');
        } else {
            // Handle shipping address case
            var $newEl = $el.parents('form').find('.addressSelector option[value=new]');
            $newEl.prop('selected', 'selected');
            $newEl.parent().trigger('change');
        }
    });
}

base.methods.optionValueForAddress = function (shipping, selected, order, options) {
    var safeOptions = options || {};
    var isBilling = safeOptions.type && safeOptions.type === 'billing';
    var className = safeOptions.className || '';
    var isSelected = selected;
    var isNew = !shipping;
    if (typeof shipping === 'string') {
        return $('<option class="' + className + '" disabled>' + shipping + '</option>');
    }
    var safeShipping = shipping || {};
    var shippingAddress = safeShipping.shippingAddress || {};

    if (isBilling && isNew && !order.billing.matchingAddressId) {
        shippingAddress = order.billing.billingAddress.address || {};
        isNew = false;
        isSelected = true;
        safeShipping.UUID = 'manual-entry';
    }

    var uuid = safeShipping.UUID ? safeShipping.UUID : 'new';
    var optionEl = $('<option class="' + className + '" />');
    optionEl.val(uuid);

    var title;

    if (isNew) {
        title = order.resources.addNewAddress;
    } else {
        title = [];
        if (shippingAddress.firstName) {
            title.push(shippingAddress.firstName);
        }
        if (shippingAddress.lastName) {
            title.push(shippingAddress.lastName);
        }
        if (shippingAddress.address1) {
            title.push(shippingAddress.address1);
        }
        if (shippingAddress.address2) {
            title.push(shippingAddress.address2);
        }
        if (shippingAddress.city) {
            if (shippingAddress.state) {
                title.push(shippingAddress.city + ',');
            } else {
                title.push(shippingAddress.city);
            }
        }
        if (shippingAddress.stateCode) {
            if(shippingAddress.stateCode != 'N/A') {
                title.push(shippingAddress.stateCode);
            }
        }
        if (shippingAddress.postalCode) {
            if (shippingAddress.stateCode !== 'N/A') {
                title.push(shippingAddress.postalCode);
            }
        }

        if (title.length > 2) {
            title = title.join(' ');
        } else {
            title = order.resources.newAddress;
        }
    }
    optionEl.text(title);

    var keyMap = {
        'data-first-name': 'firstName',
        'data-last-name': 'lastName',
        'data-address1': 'address1',
        'data-address2': 'address2',
        'data-city': 'city',
        'data-state-code': 'stateCode',
        'data-postal-code': 'postalCode',
        'data-country-code': 'countryCode',
        'data-phone': 'phone',
        'data-country-phone-num-code': 'countryPhoneNumCode'
    };
    $.each(keyMap, function (key) {
        var mappedKey = keyMap[key];
        var mappedValue = shippingAddress[mappedKey];
        // In case of country code
        if (mappedValue && typeof mappedValue === 'object') {
            mappedValue = mappedValue.value;
        }

        optionEl.attr(key, mappedValue || '');
    });

    var giftObj = {
        'data-is-gift': 'isGift',
        'data-gift-message': 'giftMessage'
    };

    $.each(giftObj, function (key) {
        var mappedKey = giftObj[key];
        var mappedValue = safeShipping[mappedKey];
        optionEl.attr(key, mappedValue || '');
    });

    if (isSelected) {
        optionEl.attr('selected', true);
    }

    return optionEl;
};

module.exports = base;
