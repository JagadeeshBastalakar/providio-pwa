'use strict';

var base = module.superModule;
var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
base.isQuickViewEnabled = corePreferences.getPreference('enableQuickView'); // default value is true
base.defaultPageSize = corePreferences.getPreference('pageSize') || base.defaultPageSize;
base.maxOrderQty = corePreferences.getPreference('maxOrderQty') || base.maxOrderQty;

module.exports = base;
