'use strict';

var Logger = require('dw/system/Logger');
var Locale = require('dw/util/Locale');
var Site = require('dw/system/Site');
var URLUtils = require('dw/web/URLUtils');
var URLAction = require('dw/web/URLAction');
var Template = require('dw/util/Template');
var HashMap = require('dw/util/HashMap');

var EXCLUDED_PARAMS_REGEX = new RegExp('[&|?]?(lang|cid|pid|cgid)=.*?(&|$)', 'g');

/**
 * @typedef {Object} getPageParametersReturn
 * @property {string} pipeline - The current pipeline
 * @property {string} code - The url parameter to add to the pipeline (cid, pid, cgid)
 * @property {string} qvalue - Search query parameter
 * @property {string} queryString - Extraneous query string added to the url (only used for search)
 * Get page parameters by parsing pdict
 * @param {dw.system.PipelineDictionary} pdict Pipeline Dictionnary
 * @returns {getPageParametersReturn} Page parameters
 */
function getPageParameters(pdict) {
    var server = require('server');
    var pipeline = pdict.action;
    var querystring = new server.querystring(pdict.queryString);
    var code = querystring.pid || querystring.cgid || querystring.cid || null;
    var qvalue = querystring.q;

    var queryString = '';
    if (pipeline === 'Search-Show' && !empty(request.httpHeaders['x-is-query_string'])) {
        queryString = '?' + request.httpHeaders['x-is-query_string'];
    }

    return {
        pipeline: pipeline,
        code: code,
        qvalue: qvalue,
        queryString: queryString
    };
}

/**
 * @typedef {Object} getUrlParametersReturn
 * @property {string} pipeline - The current pipeline
 * @property {URLParameter} urlParam - The url parameter to add to the pipeline (cid, pid, cgid)
 * @property {string} queryString - Extraneous query string added to the url (only used for search)
 * Get pipeline with parameters that apply
 * @param {dw.system.PipelineDictionary} pdict - Pipeline Dictionary
 * @returns {getUrlParametersReturn} Url parameters
 */
function getUrlParameters(pdict) {
    var URLParameter = require('dw/web/URLParameter');
    var pageParams = getPageParameters(pdict);
    var urlParameters = {
        pipeline: pageParams.pipeline,
        urlParam: '',
        queryString: pageParams.queryString
    };

    switch (pageParams.pipeline) {
        case 'Search-Show':
            if (!empty(pageParams.code)) {
                urlParameters.urlParam = new URLParameter('cgid', pageParams.code);
            } else if (!empty(pageParams.qvalue)) {
                // avoiding double search parameters on the links
                if (!(pageParams.queryString.indexOf('?q=') >= 0 || pageParams.queryString.indexOf('&q=') >= 0)) {
                    urlParameters.urlParam = new URLParameter('q', pageParams.qvalue);
                }
            }
            break;
        case 'Page-Show':
            if (!empty(pageParams.code)) {
                urlParameters.urlParam = new URLParameter('cid', pageParams.code);
            }
            break;
        case 'Product-Show':
        case 'Product-ShowInCategory':
            if (!empty(pageParams.code)) {
                urlParameters.urlParam = new URLParameter('pid', pageParams.code);
            }
            break;
        default:
            break;
    }

    return urlParameters;
}

/**
 * Returns link
 * @param {Object} urlParameters - Url parameters (pipeline, querystring)
 * @param {string} currentSiteId - Current Site ID
 * @param {string} locale - locale ID
 * @returns {string} the link
 */
function getLink(urlParameters, currentSiteId, locale) {
    return !empty(urlParameters.urlParam)
        ? URLUtils.https(new URLAction(urlParameters.pipeline, currentSiteId, locale), urlParameters.urlParam).toString()
        : URLUtils.https(new URLAction(urlParameters.pipeline, currentSiteId, locale)).toString();
}

/**
 * Get hreflang key
 * @param {string} locale - Locale ID
 * @param {string} defaultLocale - Current Site default locale
 * @returns {string} the hreflang key
 */
function getHreflangKey(locale, defaultLocale) {
    return locale === defaultLocale
        ? 'x-default'
        : locale.split('_').reverse().join('-').toLowerCase();
}

/**
 * Return list of hreflangs
 * @param {dw.system.PipelineDictionary} pdict - Pipeline Dictionary
 * @returns {array} List of hreflangs
 */
function getHreflangs(pdict) {
    var countries = require('*/cartridge/config/countries');

    var urlParameters = getUrlParameters(pdict);
    var currentSite = Site.getCurrent();

    return countries
        .reduce(function (acc, country) {
            var locale = Locale.getLocale(country.id);
            if (!empty(locale) && currentSite.allowedLocales.indexOf(locale.ID) > -1) {
                var link = getLink(urlParameters, currentSite.ID, locale.ID);

                acc.push({
                    url: link + urlParameters.queryString.replace(EXCLUDED_PARAMS_REGEX, function (match) {
                        return match.indexOf('?') > -1 && match.indexOf('&') > -1 ? '?' : '';
                    }),
                    hreflang: getHreflangKey(locale.ID, currentSite.defaultLocale)
                });
            }
            return acc;
        }, []);
}

/**
 * Renders hreflang
 * @param {dw.system.PipelineDictionary} pdict - Pipeline Dictionary
 * @returns {string} hreflang content
 */
function renderHreflang(pdict) {
    var hreflangs = getHreflangs(pdict);
    var model = new HashMap();
    model.put('hreflangs', hreflangs);
    try {
        return new Template('/seo/hreflang').render(model).text;
    } catch (e) {
        Logger.error('Error while rendering template seo/hreflang : ' + e.message);
        return '';
    }
}


module.exports = {
    getUrlParameters: getUrlParameters,
    renderHreflang: renderHreflang,
    getHreflangs: getHreflangs,
    getHreflangKey: getHreflangKey,
    getLink: getLink,
    EXCLUDED_PARAMS_REGEX: EXCLUDED_PARAMS_REGEX
};
