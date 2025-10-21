'use strict';

var formatMoney = require('dw/util/StringUtils').formatMoney;

var collections = require('*/cartridge/scripts/util/collections');
var renderTemplateHelper = require('*/cartridge/scripts/renderTemplateHelper');

/**
 * get the total price for the product line item
 * @param {dw.order.ProductLineItem} lineItem - API ProductLineItem instance
 * @returns {Object} an object containing the product line item total info.
 */
function getTotalPrice(product, lineItem) {
    var context;
    var price;
    var basePrice;
    var result = {};
    var template = 'checkout/productCard/productCardProductRenderedTotalPrice';

    if (lineItem.priceAdjustments.getLength() > 0) {
        result.nonAdjustedPrice = formatMoney(lineItem.getPrice());
    }

    price = lineItem.adjustedPrice;
    basePrice = lineItem.basePrice;

    // The platform does not include prices for selected option values in a line item product's
    // price by default.  So, we must add the option price to get the correct line item total price.
    collections.forEach(lineItem.optionProductLineItems, function (item) {
        price = price.add(item.adjustedPrice);
    });

    result.price = formatMoney(price);
    result.basePrice = formatMoney(basePrice);
    result.listPriceEach = formatMoney(lineItem.price.divide(lineItem.quantityValue));
    result.adjustedProductPriceEach = formatMoney(price.divide(lineItem.quantityValue));
    context = {
        lineItem: {
            priceTotal: result,
            price: product.price
        }
    };

    result.renderedPrice = renderTemplateHelper.getRenderedHtml(context, template);

    return result;
}

module.exports = function (object, lineItem) {
    Object.defineProperty(object, 'priceTotal', {
        enumerable: true,
        value: getTotalPrice(object, lineItem)
    });
};
