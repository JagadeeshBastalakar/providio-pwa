'use strict';

/**
 * returns countries custom object configuration either from cached server or directly from database
 */
function getCountriesPreferences() {
    var CustomObjectMgr = require('dw/object/CustomObjectMgr');
    var CacheMgr = require('dw/system/CacheMgr');
    var Site = require('dw/system/Site');

    var cache = CacheMgr.getCache('countriesPreferences');
    var cacheKey = 'countriesObject_' + Site.current.ID;

    // get the data from cached server
    var cacheIndex = cache.get('cacheIndex');
    if (cacheIndex) {
        var finalArray = [];
        for (var i = 1; i <= cacheIndex; i++) {
            if (cache.get((cacheKey + i))) {
                finalArray = finalArray.concat(cache.get((cacheKey + i)));
            }
        }
        return finalArray;
    }

    /*
     * if the data is not found in cached server, get the data from database server & cache it
     * loop over each object & create an array of countries preferences
     */
    var countriesObject = new Array();
    var objectsForCache = [];
    var cacheIndex = 1;
    CustomObjectMgr.queryCustomObjects('Countries', 'custom.enable = true', null).asList().toArray().forEach(function (obj) {
        var object = {
            'id': obj.custom.ID,
            'displayName': obj.custom.displayName,
            'defaultSelected': obj.custom.defaultSelected,
            'enable': obj.custom.enable,
            'shippingEnable': obj.custom.shippingEnable,
            'billingEnable': obj.custom.billingEnable,
            'states': obj.custom.states,
            'zipCodeRegex': obj.custom.zipCode,
            'phoneRegex': obj.custom.phone
        };
        countriesObject.push(object);
        if (objectsForCache.length === 100) {
            cache.put((cacheKey + cacheIndex), objectsForCache);
            cacheIndex++;
            objectsForCache = [];
            objectsForCache.push(object);
        } else {
            objectsForCache.push(object)
        }
        cache.put(obj.custom.ID, object);
    });

    if (objectsForCache.length > 0) {
        cache.put((cacheKey + cacheIndex), objectsForCache);
    }
    cache.put('cacheIndex', cacheIndex);

    return countriesObject;
}

/**
 * @param type {String} Type to consider 'shipping' or 'billing'
 * @returns countries object
 */
function getCountries(type) {
    var countriesObj = this.getCountriesPreferences();

    if (type == 'shipping') {
        return countriesObj.filter(function (obj) {
            return obj.enable == true && obj.shippingEnable == true;
        });
    } else if (type == 'billing') {
        return countriesObj.filter(function (obj) {
            return obj.enable == true && obj.billingEnable == true;
        });
    } else {
        return countriesObj.filter(function (obj) {
            return obj.enable == true;
        });
    }

    return countriesObj;
}

/**
 * @returns default countries needs to be assigned
 */
function getDefaultCountry() {
    var Site = require('dw/system/Site');
    var countriesObj = this.getCountriesPreferences();

    // select default country from user GeoLocation
    var selectCountryFromGeolocation = Site.current.getCustomPreferenceValue('selectDefaultCountryFromGeolocation');
    if (selectCountryFromGeolocation) {
        var countryCode = request.geolocation && request.geolocation.countryCode ? request.geolocation.countryCode : '';
        if (countryCode && this.isCountryExists(countryCode, countriesObj)) {
            return countryCode;
        }
    }

    return countriesObj.find(function (obj) {
        return obj.enable == true && obj.defaultSelected == true;
    }).id;
}

/**
 * @param countryCode
 * @returns
 */
function isCountryExists(countryCode, countriesObj) {
    var CacheMgr = require('dw/system/CacheMgr');
    var cache = CacheMgr.getCache('countriesPreferences');
    var data = cache.get(countryCode) || null;
    if (data) {
        return true;
    }
    return (countriesObj || this.getCountriesPreferences()).some(function (obj) {
        return obj.id == countryCode;
    });
}

/**
 * @param countryCode
 * @returns
 */
function getCountryObject(countryCode) {
    var countriesObj = this.getCountriesPreferences();

    var country = countriesObj.find(function (obj) {
        return obj.id == countryCode;
    });

    return country;
}

/**
 * @param countryCode
 * @returns
 */
function getZipCodePattern(countryCode) {
    var CacheMgr = require('dw/system/CacheMgr');
    var cache = CacheMgr.getCache('countriesPreferences');
    var data = cache.get(countryCode) || null;
    if (!data) {
        var countriesObj = this.getCountriesPreferences();
        data = countriesObj.find(function (obj) {
            return obj.id == countryCode;
        });
    }
    if (data && data.zipCodeRegex) {
        return data.zipCodeRegex;
    }
    return '';
}

/**
 * @param countryCode
 * @returns
 */
function getPhonePattern(countryCode) {
    var countriesObj = this.getCountriesPreferences();

    var data = countriesObj.find(function (obj) {
        return obj.id == countryCode;
    });

    if (data) {
        return data.phoneRegex;
    }

    return '^([0-9]{10})$';
}

/**
 * @returns {list} countriesList list of countries
 */
function setCountriesAndStatesOptions(addressForm, type) {
    var ArrayList = require('dw/util/ArrayList');

    var countryField = addressForm.country;
    var stateForm = addressForm.states;
    var countriesOptions = new ArrayList();
    var countriesObj = this.getCountries(type);

    countriesObj.forEach(function (countryObj) {
        countriesOptions.push({
            ID: countryObj.id,
            name: countryObj.displayName
        });

        var states = countryObj.states ? JSON.parse(countryObj.states) : {};
        var statesOptions = new ArrayList();

        Object.keys(states).forEach(function (key) {
            statesOptions.push({
                ID: states[key],
                name: key
            });
        });

        // set states options according to country
        stateForm['stateCode' + countryObj.id].setOptions(statesOptions.iterator());
    });

    // set countries options in forms
    countryField.setOptions(countriesOptions.iterator());

    return;
}

/**
 * @returns {Object} Returns all the countries & its states object.
 * This will used in JavaScript
 */
function getCountriesAndRegions() {
    var Resource = require('dw/web/Resource');

    var list = {};
    var addressForm = session.forms.countries;

    // set countries & state options
    this.setCountriesAndStatesOptions(addressForm);

    var countryField = addressForm.country;
    var stateForm = addressForm.states;
    var countryOptions = countryField.options;
    var resourceName = 'forms';

    if (countryOptions == null) {
        return list;
    }
    var _this = this;
    Object.keys(countryOptions).forEach(function (o) {
        try {
            var option = countryOptions[o];
            if (option && option.value && option.value.length > 0) {
                var stateField = stateForm['stateCode' + option.value];
                list[option.value] = {
                    regionLabel: Resource.msg(stateField.label, resourceName, 'State'),
                    postalLabel: Resource.msg('label.input.zipcode' + option.value, resourceName, 'Postal Code'),
                    phoneLabel: Resource.msg('label.input.phonenumber' + option.value, resourceName, 'Phone Number'),
                    regions: getFieldOptions(stateField, resourceName),
                    zipCodePattern: _this.getZipCodePattern(option.value),
                    phonePattren: _this.getPhonePattern(option.value)
                };
            }
        } catch (error) {
            if (!list.error) {
                list.error = [];
            }
            list.error.push('Error: ' + error);
        }
    });

    // add default country
    list.defaultCountry = this.getDefaultCountry();

    return list;
}

/**
 * returns countries codes custom object configuration either from cached server or directly from database
 * @returns {Array} The array of country codes preferences.
 */
function getCountryCodesPreferences() {
    var CustomObjectMgr = require('dw/object/CustomObjectMgr');
    var CacheMgr = require('dw/system/CacheMgr');

    var Site = require('dw/system/Site');

    var cache = CacheMgr.getCache('countriesCodesPreferences');
    var cacheKey = 'countriesCodesObject_' + Site.current.ID;

    // get the data from cached server
    var cacheIndex = cache.get('cacheIndex');
    if (cacheIndex) {
        var finalArray = [];
        for (var i = 1; i <= cacheIndex; i++) {
            if (cache.get((cacheKey + i))) {
                finalArray = finalArray.concat(cache.get((cacheKey + i)));
            }
        }
        return finalArray;
    }

    /*
     * if the data is not found in cached server, get the data from database server & cache it
     * loop over each object & create an array of countries codes preferences
     */
    var countriesCodesObject = new Array();
    var objectsForCache = [];
    var cacheIndex = 1;
    CustomObjectMgr.queryCustomObjects('countryCodes', 'custom.enable = true', null).asList().toArray().forEach(function (obj) {
        var object = {
            'id': obj.custom.ID,
            'displayName': obj.custom.displayName,
            'enable': obj.custom.enable,
            'shippingEnable': obj.custom.shippingEnable,
            'billingEnable': obj.custom.billingEnable,
            'countryPhoneNumCode': obj.custom.countryCode
        };
        countriesCodesObject.push(object);
        if (objectsForCache.length === 100) {
            cache.put((cacheKey + cacheIndex), objectsForCache);
            cacheIndex++;
            objectsForCache = [];
            objectsForCache.push(object);
        } else {
            objectsForCache.push(object)
        }
        cache.put(obj.custom.ID, object);

        if (objectsForCache.length > 0) {
            cache.put((cacheKey + cacheIndex), objectsForCache);
        }
        cache.put('cacheIndex', cacheIndex);
    });

    return countriesCodesObject;
}

/**
 * Returns country codes object based on the specified type.
 * @param {string} type - Type to consider ('shipping' or 'billing').
 * @returns {Array} Country codes object.
 */
function getCountryCodes(type) {
    var countryCodesObj = this.getCountryCodesPreferences();

    if (type == 'shipping') {
        return countryCodesObj.filter(function (obj) {
            return obj.enable == true && obj.shippingEnable == true;
        });
    } else if (type == 'billing') {
        return countryCodesObj.filter(function (obj) {
            return obj.enable == true && obj.billingEnable == true;
        });
    } else {
        return countryCodesObj.filter(function (obj) {
            return obj.enable == true;
        });
    }

    return countryCodesObj;
}

/**
 * Sets the country code options in the address form based on the specified type.
 * @param {Object} addressForm - The form object where the country codes are to be set.
 * @param {string} type - The type to consider ('shipping' or 'billing').
 */
function setCountryCodeOptions(addressForm, type) {
    var ArrayList = require('dw/util/ArrayList');

    var countryCodeField = addressForm.countryPhoneNumCode;
    var countryCodeOptions = new ArrayList();
    var countryCodesObj = this.getCountryCodes(type);

    countryCodesObj.forEach(function (countryCodeObj) {
        countryCodeOptions.push({
            ID: countryCodeObj.id,
            name: countryCodeObj.countryPhoneNumCode
        });
    });

    // set countries codes options in forms
    countryCodeField.setOptions(countryCodeOptions.iterator());

    return;
}

/**
 * @returns {Object} Returns all the country codes
 * This will used in JavaScript
 */
function getCountriesCodesCO() {
    var Resource = require('dw/web/Resource');
    var list = {};
    var addressForm = session.forms.address;

    // set countries & state options
    this.setCountryCodeOptions(addressForm);

    var countryCodeField = addressForm.countryPhoneNumCode;
    var countryCodeOptions = countryCodeField.options;

    if (countryCodeOptions == null) {
        return list;
    }
    var _this = this;

    Object.keys(countryCodeOptions).forEach(function (o) {
        try {
            var option = countryCodeOptions[o];
            if (option && option.value) {
                list[option.value] = {
                    key: option.value,
                    value: option.label
                };
            }
        } catch (error) {
            if (!list.error) {
                list.error = [];
            }
            list.error.push('Error: ' + error);
        }
    });

    return list;
}

function getFieldOptions(formField, resourceFile) {
    var Resource = require('dw/web/Resource');
    var fields = {};

    if (formField.options == null) {
        return fields;
    }

    var opts = formField.options;
    Object.keys(opts).forEach(function (o) {
        try {
            var option = opts[o];
            if (option && option.value && option.value.length > 0) {
                fields[option.value] = Resource.msg(option.label, resourceFile, option.label);
            }
        } catch (error) {
            if (!fields.error) {
                fields.error = [];
            }
            fields.error.push('Error: ' + error);
        }
    });

    return fields;
}

/**
 * This functions return boolean value true if country contains states, else false.
 * @param {string} countryCode
 * @returns {Boolean} true/false
 */
function isCountryHasStates(countryCode) {
    var countryObj = getCountryObject(countryCode);
    if (countryObj && countryObj.states) {
        return true;
    }

    return false;
}

/**
 * This functions invokes remote include to MultiCountries-Load for generating multicountries script tag.
 */
function countriesWithScriptTag() {
    const velocity = require('dw/template/Velocity');
    velocity.render('$velocity.remoteInclude(\'MultiCountries-Load\')', { velocity: velocity });
}


module.exports = {
    setCountriesAndStatesOptions: setCountriesAndStatesOptions,
    getCountriesAndRegions: getCountriesAndRegions,
    getCountriesCodesCO: getCountriesCodesCO,
    setCountryCodeOptions: setCountryCodeOptions,
    getCountryCodes: getCountryCodes,
    getCountryCodesPreferences: getCountryCodesPreferences,
    getDefaultCountry: getDefaultCountry,
    getPhonePattern: getPhonePattern,
    getZipCodePattern: getZipCodePattern,
    getCountriesPreferences: getCountriesPreferences,
    getCountryObject: getCountryObject,
    isCountryHasStates: isCountryHasStates,
    getCountries: getCountries,
    isCountryExists: isCountryExists,
    countriesWithScriptTag: countriesWithScriptTag
};