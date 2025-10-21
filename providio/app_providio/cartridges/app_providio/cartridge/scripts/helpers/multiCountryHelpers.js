'use strict';
var CustomObjectMgr = require('dw/object/CustomObjectMgr');

/**
 * Retrieves a list of regions with their corresponding country lists and display names.
 *
 * @returns {Array<Object>} An array of objects, each containing region, countryList, and displayName properties.
 */
function countriesList() {

    var RegionalList = new Array();
    CustomObjectMgr.queryCustomObjects(
        'RegionalList',
        'custom.countryList != null',
        null
    )
        .asList()
        .toArray()
        .forEach(function (obj) {
            var object = {
                region: obj.custom.Region,
                countryList: obj.custom.countryList,
                displayName: obj.custom.displayName
            };
            RegionalList.push(object);
        });
    return RegionalList;
}

// Function to convert locale from en_AT format to en/at format
function convertLocaleFormat(locale) {
    var urlEncoder = dw.system.Site.getCurrent().getCustomPreferenceValue('seoUrlFormatter').getValue();
    var splittedLocale = locale.split('_');
    var localeFormatter;
    if (urlEncoder == 'countryFirst') {
        // Ex: be/en
        localeFormatter = splittedLocale[1].toLocaleLowerCase() + '/' + splittedLocale[0];
    } else if (urlEncoder == 'localeFirst') {
        // Ex: en/be
        localeFormatter = splittedLocale[0] + '/' + splittedLocale[1].toLocaleLowerCase();
    } else if (urlEncoder == '_') {
        // Ex: en_BE
        localeFormatter = locale;
    } else if (urlEncoder == '-') {
        // Ex: en-be
        localeFormatter = splittedLocale[0] + '-' + splittedLocale[1].toLocaleLowerCase();
    }
    if (splittedLocale.length === 2) {
        return localeFormatter;
    }
    return locale; // Return the original locale if it doesn't match the expected format
}

/**
 * Sets the currency in the session based on the request and current locale.
 * @param {dw.web.HttpRequest} request - The HTTP request object.
 * @param {dw.system.Session} session - The global session object.
 */
function setCurrency(request, session) {
    // Pull in the WWW specific code.
    var WWWSessionCurrencyHandler =
        require('*/cartridge/scripts/util/checkLocaleCurrency');
    WWWSessionCurrencyHandler.setSessionCurrency(request, session);
    return;
    // The rest of this function is stock.
    var Locale = require('dw/util/Locale');
    var currency = require('dw/util/Currency');
    var countries = require('*/cartridge/config/countries');
    var currentLocale = Locale.getLocale(request.locale);
    var currentCountry = !currentLocale
        ? countries[0]
        : countries.filter(function (country) {
            return country.id === currentLocale.ID;
        })[0];
    if (session.currency
        && currentCountry
        && session.currency.currencyCode !== currentCountry.currencyCode
    ) {
        session.setCurrency(currency.getCurrency(currentCountry.currencyCode));
    }
}

/**
 * Extracts the locale from a URL path.
 * The locale is expected to be in the format `en_AT`.
 *
 * @param {string} path - The URL path to extract the locale from.
 * @returns {string|null} The locale in the format `en/at`, or `null` if no locale is found.
 */
function getLocaleFromPath(path) {
    var pathSegments = path.split('/');
    var localePattern = /^[a-z]{2}_[A-Z]{2}$/;

    for (var i = 0; i < pathSegments.length; i++) {
        if (localePattern.test(pathSegments[i])) {
            return pathSegments[i];
        }
    }

    return null; // Return an empty string if no locale is found
}

/**
 * Retrieves the locale from the custom object based on the country code.
 * Sets the locale language according to the user location and based on
 * the first language given in the custom object of countryList of the country.
 * @param {string} countryCode - The country code to query the custom object.
 * @returns {string|null} The locale string in the format `language_countryCode`, or null if not found.
 */
function getLocaleFromCountryCode(countryCode) {
    var countrySelectedCO = CustomObjectMgr.queryCustomObject('countryList', "custom.countryCode = '" + countryCode + "'");
    if (countrySelectedCO && countrySelectedCO.custom.languages) {
        var languages = countrySelectedCO.custom.languages.split(',');
        if (languages.length > 0) {
            return languages[0] + '_' + countrySelectedCO.custom.countryCode;
        }
    }
    return null;
}

module.exports = {
    countriesList: countriesList,
    convertLocaleFormat: convertLocaleFormat,
    setCurrency: setCurrency,
    getLocaleFromPath: getLocaleFromPath,
    getLocaleFromCountryCode: getLocaleFromCountryCode
}