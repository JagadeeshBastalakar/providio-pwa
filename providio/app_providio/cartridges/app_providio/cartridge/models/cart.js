'use strict';

var base = module.superModule;

/**
 * Returns if any coupon is applied to basket
 * @param {dw.order.Basket} basket - Current users's basket
 * @returns {Boolean} couponLineItems
 */
function hasCouponLineItems(basket) {
    return basket.couponLineItems.length > 0
}

/**
 * Validates coupons
 * @param {dw.order.Basket} basket - Current users's basket
 * @returns {Object} an error object
 */
function validateCoupons(basket) {
    var collections = require('*/cartridge/scripts/util/collections');
    var invalidCouponLineItem = collections.find(basket.couponLineItems, function (couponLineItem) {
        return !couponLineItem.valid;
    });

    return {
        error: !!invalidCouponLineItem
    };
}

/**
 * @constructor
 * @classdesc CartModel class that represents the current basket
 *
 * @param {dw.order.Basket} basket - Current users's basket
 * @param {dw.campaign.DiscountPlan} discountPlan - set of applicable discounts
 * GC Feature for Cart is Also Added
 */
function CartModel(basket) {
    base.call(this, basket);

    if (!basket) {
        this.hasCouponLineItems = false;
    } else {
        this.hasCouponLineItems = hasCouponLineItems(basket);
    }
    this.disableShippingMethod = '';
    if (hasPickupInstoreItem(basket)) {
        this.disableShippingMethod = 'disabled';
    }

    //Gc Changes Starts

    var Site = require('dw/system/Site');
    var isGiftCertEnabled = Site.getCurrent().getCustomPreferenceValue('isGiftCertEnabled');
    if (isGiftCertEnabled) {
        var Resource = require('dw/web/Resource');
        if (basket !== null) {
            var URLUtils = require('dw/web/URLUtils');
            var ProductLineItemsModel = require('*/cartridge/models/productLineItems');
            var GiftCertificateLineItemsModel = require('*/cartridge/models/giftCertificateLineItems');
            var giftCertificateLineItemsModel = new GiftCertificateLineItemsModel(basket.getGiftCertificateLineItems(), 'basket');
            this.giftCertificateItems = giftCertificateLineItemsModel.items;
            this.actionUrls.removeGiftCertificate = URLUtils.url('GiftCert-RemoveGiftCertLineItem').toString();
            var productLineItemsModel = new ProductLineItemsModel(basket.productLineItems, 'basket');
            this.numItems = giftCertificateLineItemsModel.totalQuantity + productLineItemsModel.totalQuantity;
        } else {
            this.giftCertificateItems = [];
        }
        this.resources = {
            numberOfItems: Resource.msgf('label.number.items.in.cart', 'cart', null, this.numItems),
            minicartCountOfItems: Resource.msgf('minicart.count', 'common', null, this.numItems),
            emptyCartMsg: Resource.msg('info.cart.empty.msg', 'cart', null)
        };
    }

    //GC Changes Ends
}

function hasPickupInstoreItem(basket) {
    var hasPickupInstore = false;

    if (basket) {
        for (var i = 0; i < basket.productLineItems.length; i++) {
            if (basket.productLineItems[i].productInventoryListID && session.custom.storeId) {
                hasPickupInstore = true;
                break;
            }
        }
    }

    return hasPickupInstore;
}

module.exports = CartModel;
