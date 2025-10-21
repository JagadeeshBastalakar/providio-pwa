'use strict';

var _super = module.superModule;

var decorators = require('*/cartridge/models/product/decorators/index');

/**
 * Decorate product with product tile information
 * @param {Object} product - Product Model to be decorated
 * @param {dw.catalog.Product} apiProduct - Product information returned by the script API
 * @param {string} productType - Product type information
 *
 * @returns {Object} - Decorated product model
 */
module.exports = function productTile(product, apiProduct, productType, options) {

    Object.defineProperty(product, 'variationAttributes', { configurable: true });
    _super.call(this, product, apiProduct, productType);
    decorators.quantity(product, apiProduct, 1);
    decorators.promotions(product, options.promotions);

    var productHelper = require('*/cartridge/scripts/helpers/productHelpers');
    var productSearchHit = productHelper.getProductSearchHit(apiProduct);
	// add product videos
    decorators.videos(product, apiProduct, { types: ['video'], quantity: 'all' });
    decorators.variantImages(product, productSearchHit);

    Object.defineProperty(product, 'productTileAddtocartFlag', {
        enumerable: true,
        value: (function () {
            if (apiProduct.variationModel.productVariationAttributes.length > 2 || productType == 'set' || productType == 'variationGroup' || !require('dw/system/Site').getCurrent().getCustomPreferenceValue('ffTileAddtocartFeature')) {
                return false;
            }
            return true;
        }())
    });

    // adding product search hit to the model to prevent calling the same function again in the flow
    Object.defineProperty(product, 'productSearchHit', {
        enumerable: true,
        value: productSearchHit
    });

    var reviewsProviderPreference = require('dw/system/Site').getCurrent().getCustomPreferenceValue('reviewsProvider');
    if (reviewsProviderPreference && reviewsProviderPreference.value === 'powerReview') {
        Object.defineProperty(product, 'prpid', {
            enumerable: true,
            value: (function () {
                return apiProduct.variant ? apiProduct.masterProduct.ID : apiProduct.ID;
            }())
        });
    }

    Object.defineProperty(product, 'showQuickView', {
        enumerable: true,
        value: (function () {
            return require('*/cartridge/config/preferences').isQuickViewEnabled;
        }())
    });

    Object.defineProperty(product, 'badges', {
        enumerable: true,
        value: ('badges' in apiProduct.custom && (apiProduct.custom.badges || (apiProduct.isVariant() ? apiProduct.getVariationModel().getMaster().custom.badges : []))) || []
    });

    if (product.productTileAddtocartFlag) {
        decorators.variationAttributes(product, options.variationModel, { attributes: '*', endPoint: 'Variation' });
        Object.defineProperty(product, 'stockNotAvailable', {
            enumerable: true,
            value: (function () {
                if (product && product.variationAttributes && product.variationAttributes.length == 1) {
                    var VA = product.variationAttributes[0];
                    if (VA && VA.values && VA.values.length > 0) {
                        for (var i = 0; i < VA.values.length; i++) {
                            if (VA.values[i].selectable) {
                                return false;
                            }
                        }
                        return true;
                    }
                }
                if (product && product.variationAttributes && product.variationAttributes.length == 2 && product.variationAttributes[1]) {
                    var sizeVA = product.variationAttributes[1];
                    if (sizeVA && sizeVA.values && sizeVA.values.length > 0) {
                        for (var i = 0; i < sizeVA.values.length; i++) {
                            if (sizeVA.values[i].selectable) {
                                return false;
                            }
                        }
                        return true;
                    }
                }
                return false;
            }())
        });
    }
    return product;
};
