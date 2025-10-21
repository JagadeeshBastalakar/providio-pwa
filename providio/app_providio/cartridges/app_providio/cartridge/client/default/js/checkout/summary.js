'use strict';

/**
 * TODO:
 *
 * This is the only place where overriding code is allowed.
 * Any custom logic or code related to checkout should be written in customCheckout.js.
 *
 */

var base = require('base/checkout/summary');

base.updateTotals = function (totals) {
    $('.shipping-total-cost').text(totals.totalShippingCost);
    $('.tax-total').text(totals.totalTax);
    $('.sub-total').text(totals.subTotal);
    $('.grand-total-sum').text(totals.grandTotal);

    // order discounts
    if (totals.orderLevelDiscountTotal.value > 0) {
        $('.order-discount').removeClass('hide-order-discount');
        $('.order-discount-total').text('- ' + totals.orderLevelDiscountTotal.formatted);
    } else {
        $('.order-discount').addClass('hide-order-discount');
    }

    // shipping discounts
    if (totals.shippingLevelDiscountTotal && totals.shippingLevelDiscountTotal.value != 0) {
        $('.shipping-discount').removeClass('hide-shipping-discount');
        $('.shipping-discount-total').text('- ' +
            totals.shippingLevelDiscountTotal.formatted);
    } else {
        $('.shipping-discount').addClass('hide-shipping-discount');
    }

    // products discounts
    if (totals.productLevelDiscountTotal && totals.productLevelDiscountTotal.value > 0) {
        $('.product-discount').removeClass('hide-product-discount');
        $('.product-discount-total').text('- ' + totals.productLevelDiscountTotal.formatted);
    } else {
        $('.product-discount').addClass('hide-product-discount');
    }
}

/**
 * This function is written to show the applied Gc Amount in order summary and to active/inactive Credit Card section in billing page
 */
base.updateGcTotals = function (order) {
    $('.gift-certificate-total').text('-' + order.gcPaymentInstrument.formattedTotal);
    $('.redemption.giftcert').html(order.gcAppliedTemplate);
    if (!order.orderIsPaid) {
        $('.js-payment-options').removeClass('d-none');
        if ($('.CREDIT_CARD-content').length > 0) {
            $('.CREDIT_CARD-content').addClass('active');
        } else if ($('.credit-card-content').length > 0) {
            $('.credit-card-content').addClass('active');
        }
        $('.gift-cert-tab').removeClass('active');
        $('.gift-cert-used').addClass('d-none');
    } else {
        if ($('.CREDIT_CARD-content').length > 0) {
            $('.CREDIT_CARD-content').removeClass('active');
        } else if ($('.credit-card-content').length > 0) {
            $('.credit-card-content').removeClass('active');
        }
        $('.gift-cert-tab').addClass('active');
        $('.gift-cert-used').removeClass('d-none');
    }
    // Adding payment method name and value to the billing form
    if (order.GCPaymentMethodName && order.GCPaymentMethodValue) {
        $('<input>').attr({
            type: 'hidden',
            class: 'gcPaymentMethodInput',
            value: order.GCPaymentMethodValue,
            name: order.GCPaymentMethodName
        }).appendTo('.redemption.giftcert');
    } else {
        if ($('.gcPaymentMethodInput').length) {
            $('.gcPaymentMethodInput').remove();
        }
    }
}

base.updateOrderGCSummaryInformation = function (order) {
    var $GCSummary = $('<div />');
        order.giftCertificateItems.forEach(function (lineItem) {
            var gli = $('[data-gc-line-item=' + lineItem.lineItem.UUID + ']');
            $GCSummary.append(gli);
        });
    $('.product-summary-block-GC').html($GCSummary.html());
}

/**
 * updates the order product shipping summary for an order model
 * @param {Object} order - the order model
 * Reason to override - Adding null check for shipping.productLineItems.items[0].fromStoreId
 */
base.updateOrderProductSummaryInformation = function (order) {
    var $productSummary = $('<div />');
    order.shipping.forEach(function (shipping) {
        shipping.productLineItems.items.forEach(function (lineItem) {
            var pli = $('[data-product-line-item=' + lineItem.UUID + ']');
            $productSummary.append(pli);
        });

        var address = shipping.shippingAddress || {};
        var selectedMethod = shipping.selectedShippingMethod;

        var nameLine = address.firstName ? address.firstName + ' ' : '';
        if (address.lastName) nameLine += address.lastName;

        var address1Line = address.address1;
        var address2Line = address.address2;

        var phoneLine = address.phone;

        var shippingCost = selectedMethod ? selectedMethod.shippingCost : '';
        var methodNameLine = selectedMethod ? selectedMethod.displayName : '';
        var methodArrivalTime = selectedMethod && selectedMethod.estimatedArrivalTime ?
            '( ' + selectedMethod.estimatedArrivalTime + ' )' :
            '';

        var tmpl = $('#pli-shipping-summary-template').clone();

        if (shipping.productLineItems.items && shipping.productLineItems.items.length > 1) {
            $('h5 > span').text(' - ' + shipping.productLineItems.items.length + ' ' +
                order.resources.items);
        } else {
            $('h5 > span').text('');
        }

        var stateRequiredAttr = $('#shippingState').attr('required');
        var isRequired = stateRequiredAttr !== undefined && stateRequiredAttr !== false;
        var stateExists = (shipping.shippingAddress && shipping.shippingAddress.stateCode) ?
            shipping.shippingAddress.stateCode :
            false;
        var stateBoolean = false;
        if ((isRequired && stateExists) || (!isRequired)) {
            stateBoolean = true;
        }

        var shippingForm = $('.multi-shipping input[name="shipmentUUID"][value="' + shipping.UUID + '"]').parent();

        if (shipping.shippingAddress &&
            shipping.shippingAddress.firstName &&
            shipping.shippingAddress.address1 &&
            shipping.shippingAddress.city &&
            stateBoolean &&
            shipping.shippingAddress.countryCode &&
            (shipping.shippingAddress.phone || ((shipping && shipping.productLineItems && shipping.productLineItems.items && shipping.productLineItems.items.length > 0 && shipping.productLineItems.items[0].fromStoreId) || false))) { // adding false in else so that else block will be executed in case of GC only and no phone number in address
            $('.ship-to-name', tmpl).text(nameLine);
            $('.ship-to-address1', tmpl).text(address1Line);
            $('.ship-to-address2', tmpl).text(address2Line);
            $('.ship-to-city', tmpl).text(address.city);
            if (address.stateCode) {
                $('.ship-to-st', tmpl).text(address.stateCode);
            }
            $('.ship-to-zip', tmpl).text(address.postalCode);
            $('.ship-to-phone', tmpl).text(phoneLine);

            if (!address2Line) {
                $('.ship-to-address2', tmpl).hide();
            }

            if (!phoneLine) {
                $('.ship-to-phone', tmpl).hide();
            }

            shippingForm.find('.ship-to-message').text('');
        } else {
            shippingForm.find('.ship-to-message').text(order.resources.addressIncomplete);
        }

        if (shipping.isGift) {
            $('.gift-message-summary', tmpl).text(shipping.giftMessage);
        } else {
            $('.gift-summary', tmpl).addClass('d-none');
        }

        // checking h5 title shipping to or pickup
        var $shippingAddressLabel = $('.shipping-header-text', tmpl);
        $('body').trigger('shipping:updateAddressLabelText', {
            selectedShippingMethod: selectedMethod,
            resources: order.resources,
            shippingAddressLabel: $shippingAddressLabel
        });

        if (shipping.selectedShippingMethod) {
            $('.display-name', tmpl).text(methodNameLine);
            $('.arrival-time', tmpl).text(methodArrivalTime);
            $('.price', tmpl).text(shippingCost);
        }

        var $shippingSummary = $('<div class="multi-shipping" data-shipment-summary="' +
            shipping.UUID + '" />');
        $shippingSummary.html(tmpl.html());
        $productSummary.append($shippingSummary);
    });

    $('.product-summary-block').html($productSummary.html());

    // Also update the line item prices, as they might have been altered
    $('.grand-total-price').text(order.totals.subTotal);
    order.items.items.forEach(function (item) {
        if (item.priceTotal && item.priceTotal.renderedPrice) {
            $('.item-total-' + item.UUID).empty().append(item.priceTotal.renderedPrice);
        }
    });
}

module.exports = base;
