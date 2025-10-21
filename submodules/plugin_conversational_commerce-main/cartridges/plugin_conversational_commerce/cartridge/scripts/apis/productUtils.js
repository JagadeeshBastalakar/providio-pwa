'use strict';

/* globals request */

const Resource = require('dw/web/Resource');
const Site = require('dw/system/Site');
const currentSite = Site.getCurrent();

/**
 * gets default locale
 * @return {string} the current locale
 */
const getCurrentLocale = () => {
    var locale = request && request.locale ? request.locale : null;
    if (!locale) {
        locale = currentSite.getDefaultLocale();
    }
    if (locale === 'default') {
        locale = Resource.msg('config.defaultLocale', 'config', 'en_US');
    }
    return locale;
};

/**
 * get site preference value by name
 * @param {string} name - site preference name
 * @returns {string|null} the site preference
 */
const getSitePreference = (name) => {
    if (!name || !currentSite || !currentSite.preferences) return null;
    var sitePrefValue = Object.hasOwnProperty.call(currentSite.preferences.custom, name)
        ? currentSite.getCustomPreferenceValue(name)
        : null;
    if (sitePrefValue && Object.hasOwnProperty.call(sitePrefValue, 'value')) {
        sitePrefValue = sitePrefValue.value;
    }
    return sitePrefValue;
};

/**
 * Generates the product URL
 * @param {string} pid - the product id
 * @return {string} the product URL
 */
function getProductUrl(pid) {
    const Logger = require('dw/system/Logger');
    const URLAction = require('dw/web/URLAction');
    const URLUtils = require('dw/web/URLUtils');
    const URLParameter = require('dw/web/URLParameter');
    const locale = getCurrentLocale();
    const siteId = currentSite.getID();

    // optional, used to set the hostname if http-host and https-host do not exist in the alias configuration
    const hostName = getSitePreference('hostname');

    const action = 'Product-Show';
    const pidParam = new URLParameter('pid', pid);

    try {
        if (siteId && locale) {
            if (hostName) {
                return URLUtils.https(new URLAction(action, siteId, locale, hostName), pidParam).toString();
            }
            return URLUtils.https(new URLAction(action, siteId, locale), pidParam).toString();
        }
    } catch (ex) {
        Logger.error(ex.toString() + ' in ' + ex.fileName + ':' + ex.lineNumber);
    }
    return URLUtils.https(action, 'pid', pid).toString();
}

module.exports = {
    getProductUrl: getProductUrl
};
