'use strict';

var server = require('server');
server.extend(module.superModule);
var productHelper = require('*/cartridge/scripts/helpers/multiCountryHelpers');
var CustomObjectMgr = require('dw/object/CustomObjectMgr');

/**
 * Handles the GET request for the Country Selector component(in footer and header section).
 * @param {Object} req - The request object
 * @param {Object} res - The response object
 * @param {Function} next - The next middleware function
 * @returns {Function} - Calls the next middleware function
 */
server.get('CountrySelector', function (req, res, next) {
    var ArrayList = require('dw/util/ArrayList');
    var LocaleModel = require('*/cartridge/models/locale');
    var Locale = require('dw/util/Locale');
    var Site = require('dw/system/Site');
    var currentSite = Site.getCurrent();
    var siteId = currentSite.getID();
    var allowedLocales = currentSite.allowedLocales;
    var currentLocale = Locale.getLocale(req.locale.id);
    var localeModel = new LocaleModel(currentLocale, allowedLocales, siteId);
    var countryCode = localeModel.locale.countryCode;
    var languageCode = localeModel.locale.language;
    var defaultRegionSelectedCO;
    var RegionalList = productHelper.countriesList();
    var allCountriesList = new ArrayList();
    var allLanguagesList = new ArrayList();
    var languageList;
    var defaultLanguageSelectedCO = CustomObjectMgr.queryCustomObject('languageList', "custom.languageCode = '" + languageCode + "'");
    var defaultCountrySelectedCO = CustomObjectMgr.queryCustomObject('countryList', "custom.countryCode = '" + countryCode + "'");
    var flagUrl = defaultCountrySelectedCO && 'flagUrl' in defaultCountrySelectedCO.custom && defaultCountrySelectedCO.custom.flagUrl ? defaultCountrySelectedCO.custom.flagUrl.absURL : '';
    if (defaultCountrySelectedCO) {
        languageList = defaultCountrySelectedCO.custom.languages.split(',');
    }
    if (languageList && languageList.length > 0) {
        for (var i = 0; i < languageList.length; i++) {
            var languageSelectedCO = CustomObjectMgr.queryCustomObject('languageList', "custom.languageCode = '" + languageList[i] + "'");
            allLanguagesList.push(languageSelectedCO);
        }
    }
    RegionalList.forEach(function (RegionalListCustomObject) {
        if (RegionalListCustomObject.countryList.includes(countryCode)) {
            defaultRegionSelectedCO = RegionalListCustomObject;
            var countries = RegionalListCustomObject.countryList.split(',');
            countries.forEach(function (regionCountryCode) {
                var countrySelectedCO = CustomObjectMgr.queryCustomObject('countryList', "custom.countryCode = '" + regionCountryCode + "'");
                allCountriesList.push(countrySelectedCO);
            });
        }
    });
    res.render('components/countrySelector', {
        allCountriesList: allCountriesList,
        allLanguagesList: allLanguagesList,
        RegionalList: RegionalList,
        defaultRegionSelectedCO: defaultRegionSelectedCO,
        defaultCountrySelectedCO: defaultCountrySelectedCO,
        defaultLanguageSelectedCO: defaultLanguageSelectedCO,
        flagUrl: flagUrl
    });
    return next();
});

/**
 * Handles the GET request for updating the language list based on the selected country.
 * @param {Object} req - The request object
 * @param {Object} res - The response object
 * @param {Function} next - The next middleware function
 * @returns {Function} - Calls the next middleware function
 */
server.get('UpdateLanguageList', function (req, res, next) {
    var ArrayList = require('dw/util/ArrayList');
    var allLanguagesList = new ArrayList();
    var renderTemplateHelper = require('*/cartridge/scripts/renderTemplateHelper');
    var countryCode = req.querystring.countryCode;
    var template = 'components/updateLanguageList';
    var context;
    var defaultLanguageSelectedCO;
    var languageList;
    var defaultCountrySelectedCO = CustomObjectMgr.queryCustomObject('countryList', "custom.countryCode = '" + countryCode + "'");
    if (defaultCountrySelectedCO) {
        languageList = defaultCountrySelectedCO.custom.languages.split(",");
    }
    if (languageList && languageList.length > 0) {
        for (var i = 0; i < languageList.length; i++) {
            var languageSelectedCO = CustomObjectMgr.queryCustomObject('languageList', "custom.languageCode = '" + languageList[i] + "'");
            var languageCode = languageList[i];
            if (i == 0) {
                defaultLanguageSelectedCO = CustomObjectMgr.queryCustomObject('languageList', "custom.languageCode = '" + languageCode + "'");
            }
            allLanguagesList.push(languageSelectedCO);
        }
    }
    context = {
        allLanguagesList: allLanguagesList,
        defaultLanguageSelectedCO: defaultLanguageSelectedCO
    };
    var data = {};
    data.renderedLanguageList = renderTemplateHelper.getRenderedHtml(context, template);
    res.json(data);
    return next();
});


/**
 * Handles the 'UpdateCountriesList' endpoint to fetch and render the updated list of countries and languages based on the provided region code.
 *
 * @param {Object} req - The server request object.
 * @param {Object} res - The server response object.
 * @param {Function} next - The next middleware function in the stack.
 */
server.get('UpdateCountriesList', function (req, res, next) {
    var ArrayList = require('dw/util/ArrayList');
    var allLanguagesList = new ArrayList();
    var renderTemplateHelper = require('*/cartridge/scripts/renderTemplateHelper');
    var regionCode = req.querystring.regioncode;
    var template = 'components/updateCountriesList';
    var context;
    var defaultLanguageSelectedCO;
    var RegionalList = productHelper.countriesList();
    var allCountriesList = new ArrayList();
    RegionalList.forEach(function (RegionalListCustomObject) {
        if (RegionalListCustomObject.region.includes(regionCode)) {
            var countries = RegionalListCustomObject.countryList.split(',');
            countries.forEach(function (regionCountryCode) {
                var countrySelectedCO = CustomObjectMgr.queryCustomObject('countryList', "custom.countryCode = '" + regionCountryCode + "'");
                if (countrySelectedCO) {
                    allCountriesList.push(countrySelectedCO);
                }
            });
        }
    });
    var languageList = allCountriesList[0].custom.languages && allCountriesList[0].custom.languages.split(',');
    if (languageList && languageList.length > 0) {
        for (var i = 0; i < languageList.length; i++) {
            var languageSelectedCO = CustomObjectMgr.queryCustomObject('languageList', "custom.languageCode = '" + languageList[i] + "'");
            var languageCode = languageList[i];
            if (i == 0) {
                defaultLanguageSelectedCO = CustomObjectMgr.queryCustomObject('languageList', "custom.languageCode = '" + languageCode + "'");
            }
            if (languageSelectedCO) {
                allLanguagesList.push(languageSelectedCO);
            }
        }
    }
    context = {
        allCountriesList: allCountriesList,
        defaultCountrySelectedCO: allCountriesList[0],
        allLanguagesList: allLanguagesList,
        defaultLanguageSelectedCO: defaultLanguageSelectedCO
    };

    var data = {
        renderedCountriesList: renderTemplateHelper.getRenderedHtml(context, template)
    };
    res.json(data);
    return next();
});

/**
 * Route to update the site based on the region code and request code.
 *
 * @function
 * @name updateSite
 * @memberof server
 * @param {Object} req - The request object from the client.
 * @param {Object} req.querystring - The query string parameters.
 * @param {string} req.querystring.code - The request code.
 * @param {string} req.querystring.regionCode - The region code.
 * @param {Object} res - The response object to send data back to the client.
 * @param {Function} next - The next middleware function in the stack.
 */
server.get('UpdateSite', function (req, res, next) {
    var Site = require('dw/system/Site');
    var reqCode = req.querystring.code;
    var regionCode = req.querystring.regionCode;
    var url;
    var redirectUrl;
    var convertedLocale = productHelper.convertLocaleFormat(reqCode);
    if (regionCode === 'EU') {
        url = Site.getCurrent().getCustomPreferenceValue('EuStoreRedirectUrl');
        redirectUrl = url + '' + convertedLocale + '/home';
    } else if (regionCode === 'AU') {
        url = Site.getCurrent().getCustomPreferenceValue('AuStoreRedirectUrl');
        redirectUrl = url;
    } else if (regionCode === 'US') {
        url = Site.getCurrent().getCustomPreferenceValue('USStoreRedirectUrl');
        redirectUrl = url;
    } else {
        return;
    }
    res.json({ redirectUrl: redirectUrl });
    next();
});


/**
 * Page-SetLocale : This end point is used to change the locale, language and currency of the site, it is not used in the base site, but it is in the base cartridge
 * @name Base/Page-SetLocale
 * @function
 * @memberof Page
 * @param {querystringparameter} - action - the end point that it should load after changing the locale
 * @param {querystringparameter} - code - the locale code to switch to
 * @param {querystringparameter} - currencyCode - the currency code to be assigned to the site
 * @param {querystringparameter} - queryString - the query string of the current request so that it be reloaded in the new locale (eg pdp)
 * @param {category} - non-sensitive
 * @param {returns} - json
 * @param {serverfunction} - get
 */
server.get('SetLocale', function (req, res, next) {
    var URLUtils = require('dw/web/URLUtils');
    var Currency = require('dw/util/Currency');
    var Site = require('dw/system/Site');
    var BasketMgr = require('dw/order/BasketMgr');
    var Transaction = require('dw/system/Transaction');
    var countries = require('*/cartridge/config/countries');
    var ApiLocale = require('dw/util/Locale');
    var Resource = require('dw/web/Resource');

    var currentBasket = BasketMgr.getCurrentBasket();
    var currentUrl = req.querystring.currentUrl;

    var QueryString = server.querystring;
    var currency;
    var currentSite = Site.getCurrent();
    var allowedCurrencies = currentSite.allowedCurrencies;
    var queryStringObj = new QueryString(req.querystring.queryString || '');
    var accountPage = req.querystring.dashboardPage;
    var hashValue = req.querystring.currentHashTag;

    if (Object.hasOwnProperty.call(queryStringObj, 'lang')) {
        delete queryStringObj.lang;
    }
    var currencyCode;
    var reqCode = req.querystring.code;
    // var regionCode = req.querystring.regionCode;
    countries.forEach(function (locale) {
        if (locale.id == reqCode) {
            currencyCode = locale.currencyCode;
        }
    });
    var redirectUrl = '';
    // if (regionCode == 'EU') {
        if (req.setLocale(reqCode)) {
            var apiLocale = ApiLocale.getLocale(reqCode);
            session.custom.countrySelector = apiLocale.country;
            session.custom.languageSelector = apiLocale.language;
            currency = Currency.getCurrency(currencyCode);
            productHelper.setCurrency(request, session);
            if (allowedCurrencies.indexOf(currencyCode) > -1
                && (currencyCode !== req.session.currency.currencyCode)) {
                req.session.setCurrency(currency);

                if (currentBasket && currency && currentBasket.currencyCode !== currency.currencyCode) {
                    Transaction.wrap(function () {
                        currentBasket.updateCurrency();
                    });
                }
            }
            var actionUrl = req.querystring.action;
            if (actionUrl === 'Order-Confirm') {
                actionUrl = 'Home-Show';
            }

            redirectUrl = URLUtils.url(actionUrl).toString();
            var qsConnector = redirectUrl.indexOf('?') >= 0 ? '&' : '?';
            redirectUrl = Object.keys(queryStringObj).length === 0
                ? redirectUrl += queryStringObj.toString()
                : redirectUrl += qsConnector + queryStringObj.toString();

            // Updating Locale in the URL if the page is GC
            var lowerUrl = currentUrl.toLowerCase();
            if (lowerUrl.includes('subscriptions')) {
                if (lowerUrl.includes('lang=')) {
                    var splittedUrl = currentUrl.split('=');
                    redirectUrl = splittedUrl[0] + '=' + reqCode;
                } else {
                    var gcEUSitePath = '/s/' + currentSite.ID + '/';
                    var gcEUSitePathAliases = Resource.msg('label.gcEUSitePathAliases', 'search', null);
                    if (lowerUrl.includes(gcEUSitePath.toLowerCase()) || lowerUrl.includes(gcEUSitePathAliases.toLowerCase())) {
                        var splitPath = lowerUrl.includes(gcEUSitePath.toLowerCase()) ? gcEUSitePath : gcEUSitePathAliases;
                        var urlParts = currentUrl.split(splitPath);
                        if (urlParts.length > 1) {
                            var remainingPath = urlParts[1];
                            var pathParts = remainingPath.split('/');
                            if (pathParts.length > 2) {
                                var splittedLocale = reqCode.split('_');
                                var formattedLocale = splittedLocale[1].toLowerCase() + '/' + splittedLocale[0];
                                var finalPath = pathParts.slice(2).join('/');
                                redirectUrl = splitPath + formattedLocale + '/' + finalPath;
                            }
                        }
                    }
                }
            }

            if (accountPage >= 1 && hashValue) {
                redirectUrl += hashValue;
            }

            res.json({
                success: true,
                redirectUrl: redirectUrl
            });
        } else {
            res.json({ error: true }); // TODO: error message
        }
    // } else if (regionCode == 'AU') {
    //     redirectUrl = Site.getCurrent().getCustomPreferenceValue('AuStoreRedirectUrl');
    // } else if (regionCode == 'US') {
    //     redirectUrl = Site.getCurrent().getCustomPreferenceValue('USStoreRedirectUrl');
    // }
    res.json({
        success: true,
        redirectUrl: redirectUrl
    });
    next();
});

server.get('Locale', function (req, res, next) {
    var LocaleModel = require('*/cartridge/models/locale');
    var Locale = require('dw/util/Locale');
    var Site = require('dw/system/Site');
    var currentSite = Site.getCurrent();
    var siteId = currentSite.getID();
    var URLUtils = require('dw/web/URLUtils');
    var Currency = require('dw/util/Currency');
    var allowedLocales = currentSite.allowedLocales;
    var countries = require('*/cartridge/config/countries');
    var BasketMgr = require('dw/order/BasketMgr');
    var Transaction = require('dw/system/Transaction');
    var QueryString = server.querystring;
    var currentBasket = BasketMgr.getCurrentBasket();
    var currency;
    var locationCode;
    var pageLoad = false;
    var isGeolocation = false;
    var isGeolocaleSet = false;
    var newLocale;
    var currentLocale;
    var localePresent = false;
    if (empty(session.custom.languageSelector)) {
        session.custom.languageSelector = 'en';
    }
    try {
        var queryValue = productHelper.getLocaleFromPath(req.path);
        if (queryValue && queryValue != null) {
            var localeCode = queryValue.split('_');
            session.custom.languageSelector = localeCode[0];
            session.custom.countrySelector = localeCode[1];
            localePresent = true;
        }
        if (request && request.geolocation && request.geolocation.countryCode) {
            if (session.custom.countrySelector !== 'undefined' && session.custom.countrySelector !== null) {
                locationCode = session.custom.countrySelector;
            } else {
                locationCode = request.geolocation.countryCode;
                isGeolocation = true;
            }
            // Handle geolocation when there is no locale specified in the URL
            if (queryValue === Site.current.defaultLocale && !empty(session.custom.geolocation) && session.custom.geolocation !== false) {
                locationCode = request.geolocation.countryCode;
                session.custom.geolocation = false;
                isGeolocation = true;
                isGeolocaleSet = true;
                localePresent = false;
            } else {
                session.custom.geolocation = false;
            }
            for (var i = 0; i < allowedLocales.length; i++) {
                var locale = allowedLocales[i];
                var apiLocale = Locale.getLocale(locale);
                if (apiLocale.country === locationCode && apiLocale.language === session.custom.languageSelector) {
                    isGeolocaleSet = true;
                    var currentlangLocale = apiLocale.ID;
                    newLocale = productHelper.getLocaleFromCountryCode(locationCode);
                    if (newLocale && !localePresent) {
                        currentlangLocale = newLocale;
                    }
                    currentLocale = Locale.getLocale(currentlangLocale);
                    var localeModel = new LocaleModel(currentLocale, allowedLocales, siteId);
                    break;
                }
            }
        }
    } catch (e) {
        var error = e;
        // TO DO
    }
    var setLocale = req.locale.id;
    if (setLocale === 'default') {
        setLocale = Site.current.defaultLocale;
    }
    if (!localeModel) {
        var localeCountryCode = setLocale.split('_')[1];
        newLocale = productHelper.getLocaleFromCountryCode(localeCountryCode);
        if (request.geolocation.countryCode !== 'BE' && localeCountryCode === 'BE') {
            localePresent = true;
            newLocale = 'en_BE';
        }
        if (newLocale && !localePresent) {
            setLocale = newLocale;
        }
        currentLocale = Locale.getLocale(setLocale);
        localeModel = new LocaleModel(currentLocale, allowedLocales, siteId);
    }

    if (isGeolocaleSet && isGeolocation) {
        pageLoad = true;
    }
    var countryCode = localeModel.locale.countryCode;
    var countrySelectedCO = CustomObjectMgr.queryCustomObject('countryList', "custom.countryCode = '" + countryCode + "'");
    var flagUrl = countrySelectedCO && 'flagUrl' in countrySelectedCO.custom && countrySelectedCO.custom.flagUrl ? countrySelectedCO.custom.flagUrl.absURL : '';
    var allowedCurrencies = currentSite.allowedCurrencies;
    var queryStringObj = new QueryString(req.querystring.queryString || '');

    if (Object.hasOwnProperty.call(queryStringObj, 'lang')) {
        delete queryStringObj.lang;
    }

    if (req.setLocale(currentLocale.ID)) {
        var apiLocale = Locale.getLocale(currentLocale.ID);
        session.custom.countrySelector = apiLocale.country;
        var currencyCode;
        var reqCode = currentLocale.ID;
        countries.forEach(function (locale) {
            if (locale.id == reqCode) {
                currencyCode = locale.currencyCode;
            }
        });
        currency = Currency.getCurrency(currencyCode);
        productHelper.setCurrency(request, session);
        if (allowedCurrencies.indexOf(currencyCode) > -1
            && (currencyCode !== req.session.currency.currencyCode)) {
            req.session.setCurrency(currency);

            if (currentBasket && currency && currentBasket.currencyCode !== currency.currencyCode) {
                Transaction.wrap(function () {
                    currentBasket.updateCurrency();
                });
            }
        }

        var redirectUrl = URLUtils.url(req.querystring.action).toString();
        var qsConnector = redirectUrl.indexOf('?') >= 0 ? '&' : '?';

        redirectUrl = Object.keys(queryStringObj).length === 0
            ? redirectUrl += queryStringObj.toString()
            : redirectUrl += qsConnector + queryStringObj.toString();
    }


    var template = '/components/header/flagSelector';

    res.render(template, { flagUrl: flagUrl, redirectUrl: redirectUrl, pageLoad: pageLoad });
    next();
});

module.exports = server.exports();