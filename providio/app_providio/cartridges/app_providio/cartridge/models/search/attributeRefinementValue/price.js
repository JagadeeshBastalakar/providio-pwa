'use strict';

var base = module.superModule;
var seoHelpers = require('*/cartridge/scripts/helpers/seoHelpers');

function PriceRefinementValueWrapper(productSearch, refinementDefinition, refinementValue) {
    base.call(this, productSearch, refinementDefinition, refinementValue);

    this.seoUrl = seoHelpers.isAddRefinementsInURLEnabled() ? seoHelpers.getPriceUrl(productSearch, this.selected, refinementValue.valueFrom, refinementValue.valueTo) : false;
}

module.exports = PriceRefinementValueWrapper;
