/**
*
* For multi-currency - checks if current request requires a session currency change.
*
*/
/* globals empty, request, session */
/* exported execute */
function execute(args: PipelineDictionary): Number {
    setSessionCurrency(request, session);
    return PIPELET_NEXT;
}

var Site = require('dw/system/Site');
var Logger = require('dw/system/Logger');
var Currency = require('dw/util/Currency');
var localeCurrencyHelper = require('*/cartridge/scripts/util/localeCurrencyHelper');
var PriceBookMgr = require('dw/catalog/PriceBookMgr');
var Transaction = require('dw/system/Transaction');

function setSessionCurrency(request, session) {
    var requestLocaleCode = request.getLocale();
    if (requestLocaleCode === 'default') {
        requestLocaleCode = 'en_US';
    }
    var localeCurrencyMap = JSON.parse(Site.getCurrent().getCustomPreferenceValue('localeCurrencyMap'));
    if (localeCurrencyMap && localeCurrencyMap.length > 0) {
        for (var i = 0; i < localeCurrencyMap.length; i++) {
            if (localeCurrencyMap[i].locale.includes(requestLocaleCode)) {
                var currencyCode = localeCurrencyMap[i].currency;
                var listPriceBookID = localeCurrencyMap[i].listPriceBook;
                var salePriceBookIDs = localeCurrencyMap[i].salePriceBook;
                session.setCurrency(Currency.getCurrency(currencyCode));
                session.custom.currencyLocale = requestLocaleCode;
                if (!empty(listPriceBookID)) {
                    session.custom.listPriceBookID = listPriceBookID;
                }
                if (!empty(salePriceBookIDs)) {
                    session.custom.salePriceBookIDs = salePriceBookIDs;
                }
                var splitLocale = requestLocaleCode.split('_');
                var countryCode = (splitLocale.length === 2) ? splitLocale[1] : '';
                localeCurrencyHelper.setActiveCountryPricebook(currencyCode,
                    countryCode, listPriceBookID, salePriceBookIDs);
                return;
            } else {
                Transaction.wrap(function () {
                    PriceBookMgr.setApplicablePriceBooks();
                });
            }
        }
    } else {
        Logger.error('Invalid format for Site Preference Locale Currency Map');
    }

    session.custom.currencyLocale = requestLocaleCode;
}
module.exports = {
    setSessionCurrency: setSessionCurrency,
    execute: execute
};