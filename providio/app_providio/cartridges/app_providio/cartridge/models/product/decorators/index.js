'use strict';

var _super = module.superModule;

_super.videos = require('*/cartridge/models/product/decorators/videos');
_super.additionalImages = require('*/cartridge/models/product/decorators/additionalImages');
_super.variantImages = require('*/cartridge/models/product/decorators/searchVariantImages');
_super.productStoreInventory = require('*/cartridge/models/product/decorators/productStoreInventory');

if ('enableCustomQuantitySelector' in dw.system.Site.current.preferences.custom && dw.system.Site.current.preferences.custom.enableCustomQuantitySelector) {
    _super.quantitySelector = require('*/cartridge/models/product/decorators/customQuantitySelector');
}

module.exports = _super;
