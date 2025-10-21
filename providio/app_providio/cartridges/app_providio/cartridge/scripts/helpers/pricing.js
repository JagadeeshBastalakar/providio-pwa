'use strict';

var base = module.superModule;
var server = require('server');

/**
 * Get a product's promotional price
 *
 * @param {dw.catalog.Product} product - Product under evaluation
 * @param {dw.util.Collection.<dw.campaign.Promotion>} promotions - Promotions that apply to this product
 * @param {dw.catalog.ProductOptionModel} currentOptionModel - The product's option model
 * @return {dw.value.Money} - Promotional price
 */
function getPromotionPrice(product, promotions, currentOptionModel) {
    var money = require('dw/value/Money');
    var collections = require('*/cartridge/scripts/util/collections');

    var PROMOTION_CLASS_PRODUCT = require('dw/campaign/Promotion').PROMOTION_CLASS_PRODUCT;
    var price = money.NOT_AVAILABLE;
    var promotion = collections.find(promotions, function (promo) {
        return promo.promotionClass && promo.promotionClass.equals(PROMOTION_CLASS_PRODUCT);
    });

    if (promotion) {
        price = currentOptionModel ?
            promotion.getPromotionalPrice(product, currentOptionModel) :
            promotion.getPromotionalPrice(product, product.optionModel);
    }

    // get product subscription price
    if (promotion && promotion.ID === 'OrdergrooveIOI' && dw.system.Site.getCurrent().getCustomPreferenceValue('subscriptionProvider') == 'ordergroove') {
        var discountPercent = promotion.custom.IOIPercentOff;
        var amountOff = promotion.custom.IOIAmountOff;

        if (!discountPercent && !amountOff) {
            return price;
        }

        var calculateHelpersIOI = require('*/cartridge/scripts/hooks/cart/calculateHelpersIOI');
        var BasketMgr = require('dw/order/BasketMgr');
        var basket = require('dw/order/BasketMgr').getCurrentOrNewBasket();

        var optins = calculateHelpersIOI.getProductOptins(basket);
        if (!optins) {
            return price;
        }

        optins.forEach(function (subscription) {
            var productID = subscription.product;
            if (product.ID === subscription.product) {
                if (amountOff) {
                    price = price.subtract(amountOff);
                } else if (discountPercent) {
                    price = price.subtractPercent(discountPercent);
                }
                return;
            }
        });
    }

    return price;
}

module.exports = {
    getPromotionPrice: getPromotionPrice
};

Object.keys(base).forEach(function (prop) {
    // eslint-disable-next-line no-prototype-builtins
    if (!module.exports.hasOwnProperty(prop)) {
        module.exports[prop] = base[prop];
    }
});
