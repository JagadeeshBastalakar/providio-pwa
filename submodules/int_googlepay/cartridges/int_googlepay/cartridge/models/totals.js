'use strict';

var base = module.superModule;

function totals(lineItemContainer) {
    base.call(this, lineItemContainer);
    //To display the Total Amount on the googlepay payment sheet.
    this.grandTotalValue = lineItemContainer.totalGrossPrice.value;
}

module.exports = totals;
