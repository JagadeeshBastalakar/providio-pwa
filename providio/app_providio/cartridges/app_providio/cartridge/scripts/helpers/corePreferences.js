'use strict';

var MarkupText = require('dw/content/MarkupText');
var EnumValue = require('dw/value/EnumValue');
var MediaFile = require('dw/content/MediaFile');
var CacheMgr = require('dw/system/CacheMgr');
var Site = require('dw/system/Site');

/**
 *
 * @param {String} preferenceID
 * @returns Object
 */
function getPreference(preferenceID) {
    var cache = CacheMgr.getCache('corePreferences');
    var preferenceKey = Site.current.ID + '-' + preferenceID;
    var preferenceValue = cache.get(preferenceKey);

    // return the null value for attribute values that are stored as a string - "null" in the custom cache
    if (preferenceValue && preferenceValue === 'null') {
        return null;
    }

    if (preferenceValue || (typeof preferenceValue === 'boolean' && preferenceValue === false)) {
        return preferenceValue;
    }
    preferenceValue = Site.getCurrent().getCustomPreferenceValue(preferenceID);

    if (preferenceValue == null) { // store the null values to cache as a string so that it can be returned from the cache next time
        cache.put(preferenceKey, 'null');
    } else if (typeof preferenceValue === 'object') {
        if (preferenceValue instanceof MarkupText || preferenceValue instanceof EnumValue) {
            preferenceValue = preferenceValue.toString();
            cache.put(preferenceKey, preferenceValue);
        } else if (preferenceValue instanceof MediaFile) {
            preferenceValue = (preferenceValue && preferenceValue.absURL && preferenceValue.absURL.toString()) || '';
            cache.put(preferenceKey, preferenceValue);
        } else if (!(preferenceValue instanceof Date)) {
            cache.put(preferenceKey, preferenceValue); // storing Array objects
        }
    } else if (typeof preferenceValue === 'boolean' || typeof preferenceValue === 'number') {
        cache.put(preferenceKey, preferenceValue);
    } else {
        preferenceValue = preferenceValue.toString();
        cache.put(preferenceKey, preferenceValue);
    }

    return preferenceValue;
}

module.exports = {
    getPreference: getPreference
};