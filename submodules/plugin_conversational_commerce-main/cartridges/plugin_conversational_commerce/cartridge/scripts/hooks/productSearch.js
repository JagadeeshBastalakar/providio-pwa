'use strict';

exports.modifyGETResponse = function (searchResponse) {
    const productUtils = require('*/cartridge/scripts/apis/productUtils');

    if (searchResponse && searchResponse.hits && searchResponse.hits.length > 0) {
        var hits = searchResponse.hits.toArray();

        hits.forEach(function (hit) {
            if (hit.productId) {
                hit.c_productUrl = productUtils.getProductUrl(hit.productId);
            }
        });
    }
};
