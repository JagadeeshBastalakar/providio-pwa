'use strict';

var BasketMgr = require('dw/order/BasketMgr');
var HashMap = require('dw/util/HashMap');
var Site = require('dw/system/Site');

function trackCartDetails(pdict, action) {
    var order = BasketMgr.getCurrentBasket();
    var cartObject = {};
    if (order) {
        cartObject.currency = Site.getCurrent().getDefaultCurrency();
        cartObject.price = order.totalGrossPrice.value;
        cartObject.items = this.getLineItems(order, action);
    }
    return cartObject;
}

function trackCheckoutDetails(pdict, action) {
    var dataLayer = new HashMap();
    var order = BasketMgr.getCurrentBasket();
    var checkoutBeginObj = {};
    if (order) {
        checkoutBeginObj.currency = Site.getCurrent().getDefaultCurrency();
        checkoutBeginObj.price = order.totalGrossPrice.value;
        checkoutBeginObj.items = this.getLineItems(order, action);
    }
    return checkoutBeginObj;
}

function trackPurchaseDetails(pdict) {
    var OrderMgr = require('dw/order/OrderMgr');

    if (pdict.order) {
        var order = OrderMgr.getOrder(pdict.order.orderNumber);
        var ecommerceObj = {
            'affiliation': Site.getCurrent().getID(),
            'transaction_id': order.orderNo,
            'value': order.totalGrossPrice.value,
            'tax': order.totalTax.value,
            'shipping': order.adjustedShippingTotalPrice.valueOrNull,
            'currency': order.currencyCode,
            'coupon': this.getCoupons(order),
            'items': this.getLineItems(order)
        };
        return ecommerceObj
    }

    return '';
}

function getLineItems(order, action) {
    var items = [];

    if (order) {
        var ProductLineItemsModel = require('*/cartridge/models/productLineItems');
        var productLineItemsModel = new ProductLineItemsModel(order.productLineItems, 'basket');

        productLineItemsModel.items.forEach(function (lineItem) {
            items.push(this.getProductDetails(lineItem, false, lineItem.quantity, action));
        });
    }

    return items;
}

/**
 * Returns round value of a number
 * @param {number} value - number
 * @returns {number} round number
 */
function round(value) {
    var num = Math.round(value * 100) / 100;
    if (Math.abs(num) < 0.0001) {
        return 0.0;
    }
    return num;
}

function getProductDetails(product, addPromo, quantityValue, action) {
    var productObj = {
        'item_id': product.id,
        'item_name': product.productName,
        'affiliation': Site.getCurrent().getID(),
        'currency': Site.getCurrent().getDefaultCurrency(),
        'item_brand': product.brand || '',
        'item_variant': product.colour || '',
        'location_id': '',
        'index': product.position || 0,
        'quantity': product.quantity || quantityValue.toString()
    }

    var productHelper = require('*/cartridge/scripts/helpers/productHelpers');
    var breadCrumbs = productHelper.getAllBreadcrumbs(null, product.id, []).reverse();
    if (breadCrumbs) {
        productObj['item_category'] = breadCrumbs[0].htmlValue;
        for (var i = 1; i < breadCrumbs.length - 1; i++) {
            productObj['item_category' + i] = breadCrumbs[i].htmlValue;
        }
    } else {
        productObj['item_category'] = product.category;
    }

    if (product.variationAttributes) {
        product.variationAttributes.forEach(function (va) {
            if (va.id === 'color') {
                if (va.values) {
                    va.values.forEach(function (colorVal) {
                        productObj.item_variant = colorVal.displayValue;
                    });
                } else {
                    productObj.item_variant = va.displayValue;
                }
            }
        });
    }

    // add price based on promotions
    var listPrice = product.price.list ? product.price.list.decimalPrice : '';
    var salePrice = product.price.sales ? product.price.sales.decimalPrice : '';
    productObj['salePrice'] = salePrice;
    productObj['price'] = (listPrice ? listPrice : (salePrice ? salePrice : ''));

    // add discount Price
    var discountPrice = '';
    if (listPrice && salePrice) {
        discountPrice = round(listPrice - salePrice);
    }
    productObj['discount'] = discountPrice.toString();

    // add list details
    if (action === 'Cart-Show') {
        productObj['item_list_id'] = 'cart_page';
        productObj['item_list_name'] = 'Cart Page';
    }

    // add list details
    if (action === 'Checkout-Begin') {
        productObj['coupon'] = '';
        productObj['item_list_id'] = 'Checkout Page';
        productObj['item_list_name'] = 'Checkout Page';
    }

    // add promo details
    if (addPromo) {
        var promotionsObj = this.getpromotionsData(product.promotions);
        if (promotionsObj && Object.keys(promotionsObj).length > 0) {
            productObj['promotion_id'] = promotionsObj.ids;
            productObj['promotion_name'] = promotionsObj.names;
            productObj['coupon'] = '';
        }
    }

    return productObj;
}

function getPaymentInstrument(order) {
    var paymentMethodUsed = [];

    order.getPaymentInstruments().toArray().forEach(function (paymentInstrument) {
        if (paymentInstrument.creditCardType) {
            paymentMethodUsed.push(paymentInstrument.creditCardType);
        } else {
            paymentMethodUsed.push(paymentInstrument.paymentMethod);
        }
    });

    return paymentMethodUsed.join(',');
}

function getCoupons(order) {
    var text = [];

    order.getCouponLineItems().toArray().forEach(function (coupon) {
        if (coupon.applied) {
            text.push(coupon.couponCode);
        }
    });

    return text.join(',');
}

function getpromotionsData(promotions) {
    var ids = [];
    var names = [];

    promotions.forEach(function (promoDetails) {
        ids.push(promoDetails.id);
        names.push(promoDetails.name);
    });

    return {
        'ids': ids.join(','),
        'names': names.join(',')
    };
}

module.exports = {
    trackCartDetails: trackCartDetails,
    trackCheckoutDetails: trackCheckoutDetails,
    trackPurchaseDetails: trackPurchaseDetails,
    getProductDetails: getProductDetails,
    getLineItems: getLineItems,
    getpromotionsData: getpromotionsData,
    getCoupons: getCoupons
};
