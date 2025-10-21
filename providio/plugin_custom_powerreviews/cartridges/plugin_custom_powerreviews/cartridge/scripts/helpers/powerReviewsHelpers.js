'use strict';

var Site = require('dw/system/Site');

/**
 * Gets the review provider from sitepreference
 *
 * @return {string} - review provider.
 */

exports.getReviewProvider = function () {
    return Site.getCurrent().getCustomPreferenceValue('reviewsProvider');
}

/**
 * Checks if power review integration is enabled.
 *
 * @return {boolean} - True if sitepreference is set to true.
 */
exports.isPowerReviewsEnabled = function () {
    return Site.getCurrent().getCustomPreferenceValue('PR_Online_Status');
};

/**
* Gets the Power review API key from Site Preferences.
*
* @returns {string} Power review API key.
*/
exports.getApiKey = function () {
    return Site.getCurrent().getCustomPreferenceValue('PRApiKey');
};

/**
* Gets the Power review Merchant ID from Site Preferences.
*
* @returns {string} Power review Merchant ID.
*/
exports.getMerchantID = function () {
    return Site.getCurrent().getCustomPreferenceValue('PRID');
};

/**
* Gets the Power review Merchant ID from Site Preferences.
*
* @returns {string} Power review Merchant Group ID.
*/
exports.getMerchantGroupID = function () {
    return Site.getCurrent().getCustomPreferenceValue('PRGID');
};

/**
* Gets the Power review default Locale from Site Preferences.
*
* @returns {string} Power review locale ID.
*/
exports.getLocale = function () {
    return Site.getCurrent().getCustomPreferenceValue('PRDefaultLocale');
};

/**
* Gets the Power review default Locale from Site Preferences.
*
* @returns {dw.value.Money} price
*/
exports.getPrice = function (apiProduct) {
    var productHelper = require('*/cartridge/scripts/helpers/productHelpers');
    var productSearchHit = productHelper.getProductSearchHit(apiProduct);
    var price = productSearchHit.getMinPrice().decimalValue;
    return price;
};

/**
* Gets the Power review page locations.
*
* @returns {setOfString} Power review locations
*/
exports.getPowerReviewsActionEndpoints = function () {
    return Site.getCurrent().getCustomPreferenceValue('PR_Action_Endpoints');
};

/**
* Checks the PR enabled on Recommendations or not
*
* @returns {boolean} Power review Enabled on recommendation.
*/
exports.isPREnabledOnRecommendation = function () {
    return Site.getCurrent().getCustomPreferenceValue('PRShowOnRecommendations');
};

/**
 * Returns variation product information
 * @param {dw.catalog.Product} product exported product
 * @return {Array} variation products info
 */
exports.getVariants = function (product) {
    var URLUtils = require('dw/web/URLUtils');
    var variants = [];
    var masterProduct = product.variant ? product.masterProduct : product;
    var iterator = masterProduct.variants.iterator();
    while (iterator.hasNext()) {
        var variationProduct = iterator.next();
        variants.push(JSON.stringify({
            name: variationProduct.getName(),
            description: variationProduct.getName(),
            url: encodeURI(URLUtils.http('Product-Show', 'pid', variationProduct.getID())),
            image_url: encodeURI(variationProduct.getImage('large').getAbsURL()),
            upc: variationProduct.getUPC(),
            page_id_variant: variationProduct.getID()
        }));
    }
    return variants;
}

/**
* Gets the Variant Data enabled in Feedless from Site Preferences.
*
* @returns {string} Power review Variants Data Enabled in Feedless.
*/
exports.isVariantsDataEnabledinFeedless = function () {
    return Site.getCurrent().getCustomPreferenceValue('powerReviewsVariantsDatainFeedlessEnabled');
};
