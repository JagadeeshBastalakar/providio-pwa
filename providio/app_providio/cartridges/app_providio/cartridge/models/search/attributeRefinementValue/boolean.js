'use strict';

var base = module.superModule;
var seoHelpers = require('*/cartridge/scripts/helpers/seoHelpers');

/**
 * @constructor
 * @classdesc Boolean attribute refinement value model
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - ProductSearchModel instance
 * @param {dw.catalog.ProductSearchRefinementDefinition} refinementDefinition - Refinement definition
 * @param {dw.catalog.ProductSearchRefinementValue} refinementValue - Raw DW refinement value
 */
function BooleanRefinementValueWrapper(productSearch, refinementDefinition, refinementValue) {
    base.call(this, productSearch, refinementDefinition, refinementValue);
    this.hitCount = refinementValue.hitCount;
    this.seoUrl = seoHelpers.isAddRefinementsInURLEnabled() ? seoHelpers.getUrl(productSearch, this.id, refinementValue.value, this.selected, this.selectable) : false;
}

module.exports = BooleanRefinementValueWrapper;
