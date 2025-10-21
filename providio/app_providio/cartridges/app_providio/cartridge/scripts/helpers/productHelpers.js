'use strict';

var base = module.superModule;

/**
 * Normalize product and return Product variation model
 * @param  {dw.catalog.Product} product - Product instance returned from the API
 * @param  {Object} productVariables - variables passed in the query string to
 *                                     target product variation group
 * @return {dw.catalog.ProductVarationModel} Normalized variation model
 */
function getVariationModel(product, productVariables) {
    var collections = require('*/cartridge/scripts/util/collections');
    var variationModel = base.getVariationModel(product, productVariables);
    try {
        if (variationModel) {
            var variationAttrs = variationModel.productVariationAttributes;
            if (!variationModel.selectedVariant && variationModel.selectedVariants.empty) {
                var colorAttr = collections.find(variationAttrs,
                    function (item) {
                        return item.ID === 'color';
                    });
                if (colorAttr) {
                    var colorValues = variationModel.getAllValues(colorAttr);
                    variationModel.setSelectedAttributeValue(colorAttr.ID, colorValues[0].ID);
                }
            }
        }
        if (variationModel) {
            var singleVariant = getSingleVariant(variationModel);
            if (singleVariant) {
                Object.keys(singleVariant).forEach(function (key) {
                    variationModel.setSelectedAttributeValue(key, singleVariant[key]);
                });
            }
        }
    } catch (error) {
        var Logger = require('dw/system/Logger');
        require('dw/system/Logger').warn('Error in [productHelpers.js] getVariationModel: ' + error.message);
    }

    return variationModel;
}

/**
 * Check if product exist in customer wishlist
 * @param {Object} currentCustomer - current customer
 * @param {string} productID - product id
 * @returns {boolean} - return boolean value if item exist in wishlist
 */
function isProductInWishlist(productID) {
    var productListHelper = require('*/cartridge/scripts/productList/productListHelpers');

    try {
        var list = productListHelper.getList(customer, {
            type: 10
        });
        var items = (list && list.items) || null;
        var productList = (items && items.toArray()) || [];
        var productListLength = productList.length;
        var item;
        for (var i = 0; i < productListLength; i++) {
            item = productList[i];
            if (item.product && item.productID === productID) {
                return true;
            }
        }
    } catch (error) {
        var Logger = require('dw/system/Logger');
        Logger.error("ProductHelper.js-isProductInWishlist. Error- {0}. Stack-{1}", error.message, error.stack);
    }

    return false;
}

/**
 * Validate the product variation model and return the variation values if the product has a single available variation
 * @param  {dw.catalog.ProductVarationModel} variationModel - ProductVarationModel
 * @return {Object} Variation attribute and its values
 */
function getSingleVariant(variationModel) {
    var collections = require('*/cartridge/scripts/util/collections');
    var availableVariant;
    var tempItem;
    var vLength = variationModel && variationModel.variants && variationModel.variants.length;
    if (vLength) {
        if (vLength === 1) {
            availableVariant = variationModel.variants[0];
        } else {
            var vCount = 0;
            collections.find(variationModel.variants,
                function (item) {
                    if (item.getAvailabilityModel().availability) {
                        tempItem = item;
                        vCount++;
                    }
                    if (vCount > 1) {
                        return true;
                    }
                }
            );
            if (vCount === 1) {
                availableVariant = tempItem;
            }
        }
        if (availableVariant) {
            var productVariationAttributes = availableVariant.variationModel.productVariationAttributes;
            var variables = {};
            collections.forEach(availableVariant.variationModel.productVariationAttributes, function (attribute) {
                var allValues = availableVariant.variationModel.getAllValues(attribute);
                if(availableVariant.variationModel.selectedVariant && (attribute.ID in availableVariant.variationModel.selectedVariant.custom || attribute.attributeID in availableVariant.variationModel.selectedVariant.custom)) {
                    variables[attribute.ID] = attribute.ID in availableVariant.variationModel.selectedVariant.custom ? availableVariant.variationModel.selectedVariant.custom[attribute.ID] : availableVariant.variationModel.selectedVariant.custom[attribute.attributeID];
                }
                else if (allValues.length) {
                    variables[attribute.ID] = allValues.get(0).ID;
                }
            });
            return variables;
        }
    }
    return false;
}
/**
 * Get information for model creation
 * @param {dw.catalog.Product} apiProduct - Product from the API
 * @param {Object} params - Parameters passed by querystring
 *
 * @returns {Object} - Config object
 */
function getConfig(apiProduct, params) {
    var variationModel = this.getVariationModel(apiProduct, params.variables);
    if (variationModel) {
        apiProduct = variationModel.selectedVariant || apiProduct; // eslint-disable-line
    }
    var PromotionMgr = require('dw/campaign/PromotionMgr');
    var promotions = PromotionMgr.activeCustomerPromotions.getProductPromotions(apiProduct);
    var optionsModel = base.getCurrentOptionModel(apiProduct.optionModel, params.options);
    var options = {
        variationModel: variationModel,
        options: params.options,
        optionModel: optionsModel,
        promotions: promotions,
        quantity: params.quantity,
        variables: params.variables,
        apiProduct: apiProduct,
        productType: base.getProductType(apiProduct)
    };

    return options;
}

/**
 * Get product category
 * @param {dw.catalog.Product} apiProduct - Product from the API
 * @returns {String} - category name
 */
function getProductCategory(apiProduct) {
    var category = '';

    if (apiProduct.variant) {
        category = apiProduct.getPrimaryCategory();
        if (!category) {
            category = apiProduct.getMasterProduct().getPrimaryCategory();
        }
    } else {
        category = apiProduct.primaryCategory;
    }

    return category;
}

/**
 * Retrieves the Product Detail Page, if available in Page Designer
 * @param {Object} reqProduct - the product as determined from the request
 * @returns {Object} a lookup result with these fields:
 * page - the page that is configured for this product, if any
 * invisiblePage - the page that is configured for this product if we ignore visibility, if it is different from page
 * aspectAttributes - the aspect attributes that should be passed to the PageMgr, null if no page was found
 */
function getPageDesignerProductPage(reqProduct) {
    if (reqProduct.template) {
        // this product uses an individual template, for backwards compatibility this has to be handled as a non-PD page
        return {
            page: null,
            invisiblePage: null,
            aspectAttributes: null
        };
    }

    var PageMgr = require('dw/experience/PageMgr');
    var HashMap = require('dw/util/HashMap');

    var product = reqProduct.raw;
    if (product === null) {
        return {
            page: null,
            invisiblePage: null,
            aspectAttributes: null
        };
    }

    // determine page on product level, taking precedence over page on category level
    var lookupProduct = product;
    var page = PageMgr.getPageByProduct(lookupProduct, true, 'pdp');
    var invisiblePage = PageMgr.getPageByProduct(lookupProduct, false, 'pdp');

    var category = lookupProduct.primaryCategory;
    if (!category) {
        category = lookupProduct.classificationCategory;
    }

    // if no page could be determined on product level try to find it on category level
    if (!page && category) {
        page = PageMgr.getPageByCategory(category, true, 'pdp');

        if (!invisiblePage) {
            invisiblePage = PageMgr.getPageByCategory(category, false, 'pdp');
        }
    }

    if (!page && product.variant) {
        // determine page on product master level, taking precedence over page on category level
        lookupProduct = product.masterProduct;
        page = PageMgr.getPageByProduct(lookupProduct, true, 'pdp');
        invisiblePage = PageMgr.getPageByProduct(lookupProduct, false, 'pdp');

        category = lookupProduct.primaryCategory;
        if (!category) {
            category = lookupProduct.classificationCategory;
        }

        // if no page could be determined on product master level try to find it on category level
        if (!page && category) {
            page = PageMgr.getPageByCategory(category, true, 'pdp');

            if (!invisiblePage) {
                invisiblePage = PageMgr.getPageByCategory(category, false, 'pdp');
            }
        }
    }

    if (page) {
        var aspectAttributes = new HashMap();
        aspectAttributes.category = category;
        aspectAttributes.product = product;

        return {
            page: page,
            invisiblePage: page.ID !== invisiblePage.ID ? invisiblePage : null,
            aspectAttributes: aspectAttributes
        };
    }

    return {
        page: null,
        invisiblePage: invisiblePage,
        aspectAttributes: null
    };
}

module.exports = {
    getProductCategory: getProductCategory,
    getVariationModel: getVariationModel,
    getConfig: getConfig,
    getPageDesignerProductPage: getPageDesignerProductPage,
    isProductInWishlist: isProductInWishlist
};

Object.keys(base).forEach(function (prop) {
    // eslint-disable-next-line no-prototype-builtins
    if (!module.exports.hasOwnProperty(prop)) {
        module.exports[prop] = base[prop];
    }
});
