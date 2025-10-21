'use strict';

var base = module.superModule;

var Site = require('dw/system/Site');
var formatMoney = require('dw/util/StringUtils').formatMoney;
var Money = require('dw/value/Money');

/**
 * Accepts a total object and formats the value
 * @param {dw.value.Money} total - Total price of the cart
 * @returns {string} the formatted money value
 */
function getTotals(total) {
    return !total.available ? '-' : formatMoney(total);
}

/**
 * Returns product level discount amount
 * @param {dw.order.lineItemContainer} lineItemContainer - The current user's line item container
 */
function getProductLevelDiscountTotal(lineItemContainer) {
    var amount = new Money(0, lineItemContainer.currencyCode);

    // loop through all the line items & get the required price adjustment
    try {
        lineItemContainer.getAllLineItems().toArray().forEach(function (lineItem) {
            var PriceAdjustment = require('dw/order/PriceAdjustment');
            var Promotion = require('dw/campaign/Promotion');

            if (lineItem instanceof PriceAdjustment && lineItem.promotion && lineItem.promotion.promotionClass == Promotion.PROMOTION_CLASS_PRODUCT) {
                amount = amount.add(lineItem.getPrice().multiply(-1));
            }
        });
    } catch (e) {
        require('dw/system/Logger').error('[totals.js] \n 1) Error Message: {0} \n 2) Error{1}', e.message, e.stack);
    }

    return {
        value: amount.value,
        formatted: formatMoney(amount)
    };
}

/**
 * @constructor
 * @classdesc totals class that represents the order totals of the current line item container
 *
 * @param {dw.order.lineItemContainer} lineItemContainer - The current user's line item container
 * Added Gc Fearure for Total Model
 */
function totals(lineItemContainer) {
    base.call(this, lineItemContainer);
    // Adding ProductLevel Discounts
    var displayProductLevelDiscounts  = Site.getCurrent().getCustomPreferenceValue('displayProductLevelDiscounts');
    if (displayProductLevelDiscounts) {
        var amount = new Money(0, lineItemContainer.currencyCode);
        this.productLevelDiscountTotal = {value: amount.value, formatted: formatMoney(amount)};
        if (lineItemContainer) {
            this.productLevelDiscountTotal = getProductLevelDiscountTotal(lineItemContainer);
            // add product discount amount to subtotal
            if (this.productLevelDiscountTotal && this.productLevelDiscountTotal.value && this.productLevelDiscountTotal.value > 0) {
                var productLevelDiscountTotalMoney = new Money(this.productLevelDiscountTotal.value, lineItemContainer.currencyCode);
                this.subTotal = getTotals(lineItemContainer.getAdjustedMerchandizeTotalPrice(false).add(productLevelDiscountTotalMoney));
            }
        }
    }

    // Gc Changes Starts
    var isGiftCertEnabled = Site.getCurrent().getCustomPreferenceValue('isGiftCertEnabled');
    if (isGiftCertEnabled) {
        if (lineItemContainer) {
            this.subTotal = getTotals(lineItemContainer.getAdjustedMerchandizeTotalPrice(false).add(lineItemContainer.giftCertificateTotalPrice));
        }
    }
    // GC Changes Ends
}

module.exports = totals;
