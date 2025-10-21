'use strict';

const Site = require('dw/system/Site');
const CacheMgr = require('dw/system/CacheMgr');
const CatalogMgr = require('dw/catalog/CatalogMgr');
var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');

const NOW = new Date();
const CACHE_ID = 'Scorchers';
const CACHE_KEY_PRODUCTS = 'products.' + Site.current.ID;
const scorchersCache = CacheMgr.getCache(CACHE_ID);

function Scorchers () {}

Scorchers.config = {
    duration: corePreferences.getPreference('scorcher_duration'),
    startTime: corePreferences.getPreference('scorcher_startTime'),
    couponID: corePreferences.getPreference('scorcher_coupon'),
    categoryID: corePreferences.getPreference('scorcher_categoryID'),
    scorcherEnabled: corePreferences.getPreference('enableScorchers')
};
Object.freeze(Scorchers.config);

/**
 * @returns boolean
 */
Scorchers.isEnabled = function () {
    return Scorchers.config.duration && Scorchers.config.startTime instanceof Date;
};

/**
 * @returns boolean
 */
Scorchers.isRunning = function () {
    return Scorchers.isEnabled() && Scorchers.getCurrent() !== null;
};

/**
 * @returns Date
 */
Scorchers.getCurrent = function () {
    var time = Scorchers._buildDate(NOW);
    return Scorchers.getForTime(time);
};

/**
 * @returns Date
 */
Scorchers.getNext = function () {
    var time = Scorchers._buildDate(NOW, 1);
    return Scorchers.getForTime(time);
};

/**
 * @param {Date} [targetDate]
 * @returns {pid: string, position: Number, startTime: Date, endTime: Date}
 */
Scorchers.getForTime = function (targetDate) {
    var targetDate = targetDate || new Date();
    var position = Scorchers.getPosition(targetDate);
    var productsIDs = Scorchers.getScorcherProductIDs();
    if (position < 0 || position > productsIDs.length -1 || !Scorchers.config.scorcherEnabled) {
        return null;
    }
    var productID = productsIDs[position];
    var startDate = Scorchers._buildDate(targetDate);
    var endDate = Scorchers._buildDate(startDate, 1);
    return {
        pid: productID,
        position: position,
        startTime: startDate,
        endTime: endDate
    };
};

/**
 * @param {string} [productID]
 * @returns {{pid: string, position: Number, startTime: Date, endTime: Date}}
 */
Scorchers.getForProduct = function(productID) {
    var productIDs = Scorchers.getScorcherProductIDs();
    var position = productIDs.indexOf(productID);
    if (position === -1) {
        return null;
    }
    var startDate = new Date(Scorchers.config.startTime.getTime() + position * Scorchers.config.duration * 1000);
    var endDate = new Date(startDate.getTime() + Scorchers.config.duration * 1000 * 60);
    return {
        pid: productID,
        position: position,
        startTime: startDate,
        endTime: endDate
    };
}

/**
 * @param {Date} [targetDate]
 * @returns Number
 */
Scorchers.getPosition = function (targetDate) {
    targetDate = targetDate || new Date();
    if (!Scorchers.config.startTime) {
        return -1;
    }
    var timePassed = targetDate.getTime() - Scorchers.config.startTime.getTime();
    var position = Math.floor(timePassed / (Scorchers.config.duration * 1000));
    if (position < 0) {
        position = -1;
    }
    return position;
};

/**
 * @returns [Array]
 */
Scorchers.getScorcherProductIDs = function () {
    return scorchersCache.get(CACHE_KEY_PRODUCTS, function () {
        var productIDs = [];
        var category = CatalogMgr.getCategory(Scorchers.config.categoryID);
        if(category)
        {
            var scorchers = category.onlineProducts.iterator();
            while (scorchers.hasNext()) {
                let product = scorchers.next();
                productIDs.push(product.ID);
            }
        }
        return productIDs;
    });
}


/**
 * @param {Date} [date]
 * @param {Number} [offsetWithNumberOfPositions]
 * @returns Date
 */
Scorchers._buildDate = function (date, offsetWithNumberOfPositions) {
    if (!date) {
        date = new Date();
    }
    date = new Date(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes());
    if (offsetWithNumberOfPositions) {
        date = new Date(date.getTime() + offsetWithNumberOfPositions * Scorchers.config.duration * 1000);
    }
    return date;
}

/**
 * @returns boolean
 */
Scorchers.isProductDealActive = function(productID) {
    if (!Scorchers.isRunning()) {
        return false;
    }
    var scorcher = Scorchers.getForProduct(productID);

    return (scorcher && NOW.getTime() >= scorcher.startTime.getTime() && NOW.getTime() <= scorcher.endTime.getTime());
}


Scorchers.cleanCache = function () {
    scorchersCache.invalidate(CACHE_KEY_PRODUCTS);
}

module.exports = Scorchers;
