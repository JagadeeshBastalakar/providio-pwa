'use strict';

var base = module.superModule;
var seoHelpers = require('*/cartridge/scripts/helpers/seoHelpers');

function SizeRefinementValueWrapper(productSearch, refinementDefinition, refinementValue) {
    base.call(this, productSearch, refinementDefinition, refinementValue);
    
    this.seoUrl = (seoHelpers.isAddRefinementsInURLEnabled()) ? seoHelpers.getUrl(productSearch, this.id, refinementValue.value, this.selected, this.selectable) : false;
}

module.exports = SizeRefinementValueWrapper;
