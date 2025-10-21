/* globals dw */
var Site = require('dw/system/Site');
var Logger = require('dw/system/Logger');
var PriceBookMgr = require('dw/catalog/PriceBookMgr');
var ArrayList = require('dw/util/ArrayList');
var Transaction = require('dw/system/Transaction');
/**
 * Sets the active price books based on currency code, country code, and price book IDs.
 * @param {string} currencyCode - The currency code for which the price books are being set.
 * @param {string} countryCode - The country code for which the price books are being set.
 * @param {string} listPriceBookID - The ID of the list price book.
 * @param {string} salePriceBookIDs - A comma-separated string of sale price book IDs.
 */
function setActiveCountryPricebook(currencyCode, countryCode, listPriceBookID, salePriceBookIDs) {
    if (Site.current.getCustomPreferenceValue('priceBookActivation') !== true) {
        return;
    }
    var bestMatchPriceBook = new ArrayList();
    if (!empty(listPriceBookID) && listPriceBookID) {
        bestMatchPriceBook.push(PriceBookMgr.getPriceBook(listPriceBookID));
    }
    if (!empty(salePriceBookIDs) && salePriceBookIDs) {
        var salePriceBookIdsArray = salePriceBookIDs.split(',');
        if (salePriceBookIdsArray.length > 0) {
            salePriceBookIdsArray.forEach(function (salePriceBookID) {
                bestMatchPriceBook.push(PriceBookMgr.getPriceBook(salePriceBookID));
            });
        }
    }
    Transaction.wrap(function () {
        if (bestMatchPriceBook.length > 0) {
            PriceBookMgr.setApplicablePriceBooks(bestMatchPriceBook.toArray());
        } else {
            Logger.error('SitePriceBookRules: Could not find a best match pricebook for ('
                + currencyCode + ', ' + countryCode + ') on ' + dw.system.Site.current.ID);
            // Verified on sandbox that calling this function with no parameters clears the list,
            // falling back to all site assigned pricebooks.
            PriceBookMgr.setApplicablePriceBooks();
        }
    });
}


module.exports = {
    setActiveCountryPricebook: setActiveCountryPricebook
};