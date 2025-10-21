'use strict';

var base = module.superModule;
var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');

function getObjectValues(obj) {
    var valueArray = [];
    if (obj) {
        Object.keys(obj).forEach(function (key) {
            valueArray.push(obj[key]);
        });
    }

    return JSON.stringify(valueArray);
}

/**
 * Added this to resolve the console errors
 * @returns {string} AllowedCountries
 */
base.getAllowedCountryCodes = function getAllowedCountryCodes() {
  return getObjectValues(corePreferences.getPreference('allowedCountryCodes') || '');
};

module.exports = base;
