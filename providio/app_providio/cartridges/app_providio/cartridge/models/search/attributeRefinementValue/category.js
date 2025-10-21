'use strict';

var base = module.superModule;
var seoHelpers = require('*/cartridge/scripts/helpers/seoHelpers');

/**
 * @constructor
 * @classdesc Category attribute refinement value model
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - ProductSearchModel instance
 * @param {dw.catalog.ProductSearchRefinementDefinition} refinementDefinition - Refinement definition
 * @param {dw.catalog.ProductSearchRefinementValue} refinementValue - Raw DW refinement value
 * @param {boolean} selected - Selected flag
 */
function CategoryRefinementValueWrapper(productSearch, refinementDefinition, refinementValue, selected) {
    base.call(this, productSearch, refinementDefinition, refinementValue, selected);
    var hitCount = 0
    if (require('dw/system/Site').getCurrent().getCustomPreferenceValue('EnableProductsCountInCatFilter')) {
        var collections = require('*/cartridge/scripts/util/collections');
        var productsCollection = refinementValue.products;
        collections.forEach(productsCollection, function (product) {
            if (product.online && product.searchable) {
                hitCount++;
            }
        });
    }
    this.hitCount = hitCount;
    this.seoUrl = seoHelpers.isAddRefinementsInURLEnabled() ? seoHelpers.getCategoryUrl(productSearch, this.id, this.value, this.selected) : false;
}

module.exports = CategoryRefinementValueWrapper;
