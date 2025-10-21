'use strict';

var base = module.superModule;

function getFilters(queryString) {
    var somPreferences = require('*/cartridge/config/somPreferences');
    var returnObj = {};

    if (!somPreferences || !somPreferences.filters || !somPreferences.filters[0] || !queryString) {
        return returnObj;
    }

    var defaultFilter = somPreferences && somPreferences.filters[0] ? somPreferences.filters[0] : [];
    var filterUnit = queryString && queryString.filterUnit ? queryString.filterUnit : defaultFilter.filterName;
    var filterMultplier = queryString && queryString.filterValue ? queryString.filterValue : defaultFilter.multiplier;
    var getAllFilter = filterUnit === 'all';
    var filterYear = 0;
    if (filterUnit === 'year' || queryString.filterYear) {
        filterYear = queryString && queryString.filterYear ? queryString.filterYear : somPreferences.filters[0].multiplier;
    }
    var filterUnitValue = 0;
    var offsetValue = 0;

    if (filterUnit && filterYear === 0 && !getAllFilter) {
        switch (filterUnit) {
            case 'days':
                filterUnitValue = somPreferences.filterUnits.days;
                break;
            case 'weeks':
                filterUnitValue = somPreferences.filterUnits.weeks;
                break;
            case 'months':
                filterUnitValue = somPreferences.filterUnits.months;
                break;
            case 'years':
                filterUnitValue = somPreferences.filterUnits.years;
                break;
            default :
                return returnObj;
        }
    }

    if (filterUnitValue && !getAllFilter) {
        offsetValue = filterUnitValue * filterMultplier;
        var today = new Date();
        var newDate = Date.parse(today) - offsetValue;
        var offsetDate = new Date(newDate);
        var day = offsetDate.getDate();
        var month = offsetDate.getMonth();

        var dateStr = '' + offsetDate.getFullYear() + '-' + ((month + 1) < 10 ? '0' : '') + (month + 1) + '-' + (day < 10 ? '0' : '') + day + 'T00:00:00.000Z';
        returnObj.fromDate = dateStr;
    } else if (filterYear && !getAllFilter) {
        returnObj.year = filterYear;
    }

    return returnObj;
}

function getOrders (currentCustomer, queryString, locale) {
    var Logger = require('dw/system/Logger');
    var Site = require('dw/system/Site').getCurrent();
    var omsProvider = Site.getCustomPreferenceValue('omsProvider');
    if (omsProvider && omsProvider == 'salesforce') {
        var som = require('*/cartridge/scripts/som');
        var somPreferences = require('*/cartridge/config/somPreferences');
        var orders = [];
        var filters = getFilters(queryString);

        var somApiResponse = som.getOrders(currentCustomer.raw, filters);

        if (somApiResponse && somApiResponse.ok) {
            orders = base.createOrderModels(somApiResponse);
        } else {
            Logger.error('Error getting orders from SOM. \n ' + JSON.stringify(somApiResponse, null, 4));
        }
        return {
            orders: orders,
            filterValues: somPreferences.filters ? somPreferences.filters : []
        };
    } else {
        return base.getOrders (currentCustomer, queryString, locale);
    }
}

module.exports = {
    getFilters: getFilters,
    getOrders: getOrders
};

Object.keys(base).forEach(function (prop) {
    // eslint-disable-next-line no-prototype-builtins
    if (!module.exports.hasOwnProperty(prop)) {
        module.exports[prop] = base[prop];
    }
});
