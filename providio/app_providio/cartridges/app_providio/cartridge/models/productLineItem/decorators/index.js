'use strict';

var _super = module.superModule;

_super.inventory = require('*/cartridge/models/productLineItem/decorators/inventory')
_super.storeInventory = require('*/cartridge/models/productLineItem/decorators/storeInventory')

module.exports = _super;
