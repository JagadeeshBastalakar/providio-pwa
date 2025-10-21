'use strict';

module.exports = function (object, product) {
    Object.defineProperty(object, 'inventory', {
        enumerable: true,
        value: product.availabilityModel.inventoryRecord.ATS.value
    });
};
