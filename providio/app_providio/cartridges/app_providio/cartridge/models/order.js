'use strict';

var base = module.superModule;
/**
 * Returns if any coupon is applied to basket
 * @param {dw.order.lineItemContainer} lineItemContainer - The current user's line item container
 * @returns {Boolean} couponLineItems
 */
function hasCouponLineItems(lineItemContainer) {
    return lineItemContainer.couponLineItems.length > 0
}

function getTotals(total) {
    var formatMoney = require('dw/util/StringUtils').formatMoney;
	return !total.available ? '-' : formatMoney(total);
}

/**
 * Validates coupons
 * @param {dw.order.lineItemContainer} lineItemContainer - The current user's line item container
 * @returns {Object} an error object
 */
function validateCoupons(lineItemContainer) {
    var collections = require('*/cartridge/scripts/util/collections');
    var invalidCouponLineItem = collections.find(lineItemContainer.couponLineItems, function (couponLineItem) {
        return !couponLineItem.valid;
    });

    return {
        error: !!invalidCouponLineItem
    };
}

/**
 * Order class that represents the current order
 * @param {dw.order.LineItemCtnr} lineItemContainer - Current users's basket/order
 * @param {Object} options - The current order's line items
 * @param {Object} options.config - Object to help configure the orderModel
 * @param {string} options.config.numberOfLineItems - helps determine the number of lineitems needed
 * @param {string} options.countryCode - the current request country code
 * @constructor
 * Added Gc Feature for Order Modal.
 */
function OrderModel(lineItemContainer, options) {
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
    base.call(this, lineItemContainer, options);
    if ('shipRocketCost' in lineItemContainer.custom && lineItemContainer.custom.shipRocketCost) {
        this.shipping[0].selectedShippingMethod.shippingCost = getTotals(lineItemContainer.shippingTotalNetPrice);
        this.shipping[0].selectedShippingMethod.displayName = lineItemContainer.custom.shipRocketCourierName;
    }
    if (!lineItemContainer) {
        this.hasCouponLineItems = false;
    } else {
        this.customerEmail = lineItemContainer.customerEmail;
        this.hasCouponLineItems = hasCouponLineItems(lineItemContainer);
    }
    this.multiShip = false;
    if (lineItemContainer && lineItemContainer.shipments && lineItemContainer.shipments.length > 0) {
        var defaultShipments = ['me', 'GC-Shipment'];
        var shipments = lineItemContainer.shipments;
        for (var i = 0; i < shipments.length; i++) {
            if(shipments[i] && defaultShipments.indexOf(shipments[i].ID) < 0) {
                this.multiShip = true;
                break;
            }
        }
    }

    // GC Changes Starts

    if (corePreferences.getPreference('isGiftCertEnabled')) {
        if (lineItemContainer != null) {
            var Resource = require('dw/web/Resource');
            var formatMoney = require('dw/util/StringUtils').formatMoney;
            var GiftCertificateLineItemsModel = require('*/cartridge/models/giftCertificateLineItems');
            var GiftCertificatePIModel = require('*/cartridge/models/giftCertificatePaymentInstrument');
            var giftCertificateLineItemsModel = new GiftCertificateLineItemsModel(lineItemContainer.getGiftCertificateLineItems(), 'order');
            this.giftCertificateItems = giftCertificateLineItemsModel.items;
            if (this.items != null) {
                this.items.totalQuantity += giftCertificateLineItemsModel.totalQuantity;
            }
            this.gcPaymentInstrument = new GiftCertificatePIModel(lineItemContainer.giftCertificatePaymentInstruments);

            if (this.gcPaymentInstrument.total > 0 && this.totals) {
                var remainingAmount = (lineItemContainer.totalGrossPrice.value) - (this.gcPaymentInstrument.total).toFixed(2);
                this.totals.grandTotal = formatMoney(dw.value.Money(remainingAmount, session.getCurrency()));
                this.orderIsPaid = !remainingAmount;
            } else {
                this.grandTotal = getTotals(lineItemContainer.totalGrossPrice);
            }

            this.productLineItemSize = lineItemContainer.getProductLineItems().size();
            this.resources.giftCertType = Resource.msg('giftcert.payment.type', 'giftcert', null);

            var safeOptions = options || {};
            var shipmentWithPLI = [];
            // skipping shipment only with gift certificate
            for (var i = 0; i < lineItemContainer.shipments.length; i++) {
                if (lineItemContainer.shipments[i].productLineItems.length > 0) {
                    shipmentWithPLI.push(lineItemContainer.shipments[i]);
                }
            }
            var usingMultiShipping = (safeOptions.usingMultiShipping
                || shipmentWithPLI.length > 1);
            this.usingMultiShipping = usingMultiShipping;
            this.totalGrossPrice = {};
            this.totalGrossPrice.value = lineItemContainer.totalGrossPrice.value;
        } else {
            this.giftCertificateItems = [];
            this.gcPaymentInstrument = [];
            this.productLineItemSize = 0;
            this.usingMultiShipping = null;
        }
    }
    // GC Changes Ends

}

module.exports = OrderModel;
