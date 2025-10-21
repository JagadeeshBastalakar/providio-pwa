'use strict';

module.exports = function (object, variationModel) {
    var readyToOrder;
    if (!variationModel || (!object.master && !variationModel.selectedVariant && variationModel.variants.length == 0)) {
        readyToOrder = true; //If it is not the master and the variant is not selected, it means it is not a variant.
    } else {
        readyToOrder = !!variationModel.selectedVariant; // If no variant is selected, it means it is the master.
    }
    Object.defineProperty(object, 'readyToOrder', {
        enumerable: true,
        value: readyToOrder
    });
};
