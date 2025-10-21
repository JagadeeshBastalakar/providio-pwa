'use strict';

var base = module.superModule;

var Money = require('dw/value/Money');
var formatMoney = require('dw/util/StringUtils').formatMoney;
var priceHelper = require('*/cartridge/scripts/helpers/pricing');
var DefaultPrice = require('*/cartridge/models/price/default');

function toPriceModel(price) {
    var value = price.available ? price.getDecimalValue().get() : null;
    var currency = price.available ? price.getCurrencyCode() : null;
    var formattedPrice = price.available ? formatMoney(price) : null;
    var decimalPrice;

    if (formattedPrice) { decimalPrice = price.getDecimalValue().toString(); }

    return {
        value: value,
        currency: currency,
        formatted: formattedPrice,
        decimalPrice: decimalPrice
    };
}

/**
 * This is responsible for fixing the price in case of scorcher deal active with the new scorcher price.
 * @param {Object} [product]
 * @param {Object} [options]
 * @returns {Object} [price]
 */
function getRenderedPrice(price) {
    var context = {
        price: price
    };
    return priceHelper.renderHtml(priceHelper.getHtmlContext(context));
}

function fixPliScorcherPrice(product, options) {
    var Scorchers = require('*/cartridge/scripts/Scorchers');
	var pli = options.lineItem;
    if (pli && 'isScorcherDeal' in pli.custom && pli.custom.isScorcherDeal && 'scorcherPrice' in pli.product.custom && Scorchers.isProductDealActive(pli.productID) && pli.product.custom.scorcherPrice) {
        var currencyCode = pli.basePrice.currencyCode;
        var listPrice = new Money(pli.basePrice.value, currencyCode);
        var salesPrice = new Money(pli.product.custom.scorcherPrice, product.price.sales.currency);
        product.price.list = product.price.sales;
        product.price.sales = toPriceModel(salesPrice);
    }
    Object.defineProperty(product, 'renderedPriceUpdated', {
        enumerable: true,
        value: getRenderedPrice(product.price)
    });
}

module.exports = {
    getPrice: base.getPrice,
    fixPliScorcherPrice: fixPliScorcherPrice
};
