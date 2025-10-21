'use strict';

var _super = module.superModule;

var decorators = require('*/cartridge/models/product/decorators/index');

/**
 * Decorate product with full product information
 * @param {Object} product - Product Model to be decorated
 * @param {dw.catalog.Product} apiProduct - Product information returned by the script API
 * @param {Object} options - Options passed in from the factory
 * @property {dw.catalog.ProductVarationModel} options.variationModel - Variation model returned by the API
 * @property {Object} options.options - Options provided on the query string
 * @property {dw.catalog.ProductOptionModel} options.optionModel - Options model returned by the API
 * @property {dw.util.Collection} options.promotions - Active promotions for a given product
 * @property {number} options.quantity - Current selected quantity
 * @property {Object} options.variables - Variables passed in on the query string
 *
 * @returns {Object} - Decorated product model
 */
module.exports = function fullProduct(product, apiProduct, options) {
    // this will allow to modify images object from product
    Object.defineProperty(product, 'images', { configurable: true });

    _super.call(this, product, apiProduct, options);

    // add product videos & hi-res images
    if (options.variationModel) {
        decorators.videos(product, options.variationModel, { types: ['video'], quantity: 'all' });
        decorators.additionalImages(product.images, options.variationModel, { types: ['hi-res', 'pdp'], quantity: 'all' });
    } else {
        decorators.videos(product, apiProduct, { types: ['video'], quantity: 'all' });
        decorators.additionalImages(product.images, apiProduct, { types: ['hi-res', 'pdp'], quantity: 'all' });
    }
    // If the product is searchable then only fetching the ProductSearchHit data
    if(apiProduct.searchable){
        var productHelper = require('*/cartridge/scripts/helpers/productHelpers');
        var productSearchHit = productHelper.getProductSearchHit(apiProduct);
        // adding product search hit to the model to prevent calling the same function again in the flow
        Object.defineProperty(product, 'productSearchHit', {
            enumerable: true,
            value: productSearchHit
        });
        decorators.variantImages(product, productSearchHit);
    }

    decorators.productStoreInventory(product, apiProduct);

    return product;
};
