'use strict';

/**
 * @module feeds/catalog
 */

/**
 * @type {dw.catalog.ProductSearchModel}
 */
const ProductSearchModel = require('dw/catalog/ProductSearchModel');

const imageMethods = {'transformable' : {'method' : 'getHttpsImageURL'},
						'non-transformable' : {'method' : 'getHttpsURL'}};

/**
 * @type {dw.catalog.CatalogMgr}
 */
const CatalogMgr = require('dw/catalog/CatalogMgr');

/**
 * @type {module:models/export~Export}
 */
const Export = require('../models/export');

/**
 * @type {module:models/export~Export}
 * @see https://help.marketingcloud.com/en/documentation/personalization_builder/personalization_builder_prerequisites/catalog/add_attributes/
 */
var exportModel;

/**
 * @type {dw.catalog.ProductSearchModel}
 */
var PSM;

/**
 * Object hash to manage variation masters with sliced catalog
 * @type {Object}
 */
var masterList = new dw.util.HashMap();
var PRODUCT_CUSTOM_ATTRIBUTES = [], CATEGORIES_CHAR_LIMIT = 255, CATEGORIES_DELIMITER = '|', CATEGORIES_LIMIT = 15;


function beforeStep(parameters, stepExecution) {
	exportModel = new Export(parameters, function(em){
        PSM = new ProductSearchModel();
        PSM.setCategoryID(CatalogMgr.siteCatalog.root.ID);
        PSM.setRecursiveCategorySearch(true);
        PSM.search();
        return PSM.getProducts();
    });
    //retrieving the list of custom attributes from custom object
    if (exportModel && exportModel._model && exportModel._model.definition && ('customAttributes' in exportModel._model.definition && exportModel._model.definition.customAttributes)) {
        try {
            PRODUCT_CUSTOM_ATTRIBUTES = JSON.parse(exportModel._model.definition.customAttributes);
        } catch(e) {
            PRODUCT_CUSTOM_ATTRIBUTES = [];
        }
    }
    exportModel.writeHeader();
}

function getTotalCount(parameters, stepExecution) {
    return PSM.getCount();
}

function read(parameters, stepExecution) {
    return exportModel.readNext();
}

/**
 * Returns https image link, as long as image type is defined in the property configuration
 * @param cfg
 * @param data
 * @returns {dw.web.URL}
 */
function imageLink(cfg, data) {
	let method = !!cfg.transformable && !!cfg.dimensions ? 'transformable' : 'non-transformable';

    if (cfg.hasOwnProperty('imageType')) {
        var img = data.Product.getImage(cfg.imageType);
        if (img) {
            return !!cfg.transformable && !!cfg.dimensions? img[imageMethods[method].method](cfg.dimensions).toString() : img[imageMethods[method].method]().toString();
        }
    }
}

/**
 * Returns an array of image links
 * @param cfg
 * @param data
 * @returns {Array}
 */
function images(cfg, data) {
    let method = !!cfg.transformable && !!cfg.dimensions ? 'transformable' : 'non-transformable';   
    if (cfg.hasOwnProperty('imageType')) {
        var images = data.Product.getImages(cfg.imageType);
        if (!empty(images)) {
            // Return only the first image from the array
            const firstImage = images.toArray()[0];
            if (firstImage) {
                return !!cfg.transformable && !!cfg.dimensions ? firstImage[imageMethods[method].method](cfg.dimensions).toString() : firstImage[imageMethods[method].method]().toString();
            }
        }
    }
}

/**
 * Returns the base price for a product (using pricebook inheritance to determine price ancestor)
 * @param cfg
 * @param data
 * @returns {dw.util.Decimal|void}
 */
function standardPrice(cfg, data) {
    var stdPrice;
    var priceModel;

    if (!empty(data.Product.getPriceModel())) {
        priceModel = data.Product.getPriceModel();
    } else {
        if (!data.Product.isMaster() && data.Product.getMasterProduct() && !empty(data.Product.masterProduct.getPriceModel())) {
            priceModel = data.Product.masterProduct.getPriceModel();
        } else if (data.Product.isMaster() || data.Product.isVariationGroup()) {
            priceModel = data.Product.getVariationModel().getDefaultVariant().getPriceModel();
        }
    }

    if (!empty(priceModel) && priceModel.price.available) {
        var priceBook = priceModel.priceInfo.priceBook;

        while (priceBook.parentPriceBook && priceBook.parentPriceBook.ID && priceBook.ID !== priceBook.parentPriceBook.ID) { // Ensure no endless loop
            priceBook = priceBook.parentPriceBook ? priceBook.parentPriceBook : priceBook;
        }

        stdPrice = priceModel.getPriceBookPrice(priceBook.ID);
        return stdPrice.decimalValue;
    }
}

/**
 * Fetching all the online categories of the product seperated with the pipe delimtter.
 * @param cfg
 * @param data
 * @returns {Object}
 */
function onlineCategories(cfg, data) {
    var result = '';
    var dwProductCategories = null;
    if (data.Product && data.Product.onlineCategories && data.Product.onlineCategories.length > 0) {
        dwProductCategories = data.Product.onlineCategories;
    } else if(data.Product && data.Product.variant && data.Product.masterProduct && data.Product.masterProduct.onlineCategories.length > 0) {
        dwProductCategories = data.Product.masterProduct.onlineCategories;
    }
    if (dwProductCategories) {
        for (var i = 0; i < dwProductCategories.length; i++) {
            // checking if the result can hold the cgid and a separator
            if (i < CATEGORIES_LIMIT && ((result.length + dwProductCategories[i].ID.length + 1) <= CATEGORIES_CHAR_LIMIT)) {
                result += dwProductCategories[i].ID;
            } else {
                break;
            }
            if (i != dwProductCategories.length -1) {
                result += CATEGORIES_DELIMITER;
            }
        }
        // deleting the last character of the final result if its a delimiter
        if (result[result.length - 1] === CATEGORIES_DELIMITER) {
            result = result.slice(0, result.length - 1);
        }
    }
    return result;
}

/**
 * creating a custom logic to render values of the product level custom attributes 
 * since the existing feed appears to be rendering object type
 * @param product
 * @returns {Object}
 */
function getCustomAttribute(product) {
    var result = {};
    try {
        if (PRODUCT_CUSTOM_ATTRIBUTES && PRODUCT_CUSTOM_ATTRIBUTES.length > 0) {
            for (var i = 0; i < PRODUCT_CUSTOM_ATTRIBUTES.length; i++) {
                var customAttribute = PRODUCT_CUSTOM_ATTRIBUTES[i];
                var parameterValue = '';
                if (customAttribute.attributeType === 'enum') {
                    if (product && product.custom[customAttribute.attributeID] && 'length' in product.custom[customAttribute.attributeID] && product.custom[customAttribute.attributeID].length > 0) {
                        var values = product.custom[customAttribute.attributeID];
                        for (var j = 0; j < values.length; j++) {
                            parameterValue += values[j];
                            if (j != values.length -1) {
                                parameterValue += ","
                            } 
                        }
                    }
                } else if (customAttribute.attributeType === 'string') {
                    parameterValue = product && product.custom[customAttribute.attributeID] || '';
                }
                result[customAttribute.displayName] = parameterValue;
            }
        }
    } catch (e) {
        result = {};
    }
    return result;
}

/**
 * @param {dw.catalog.Product} product
 * @param parameters
 * @param stepExecution
 * @returns {void|Function}
 */
function process(product, parameters, stepExecution) {
    var skip = false;

    //if the product is a variant and we've seen it before
    //increment how many children we've seen
    if(product.isVariant()){
    	var masterProduct = product.variationModel.master;
    	if(masterList.containsKey('id' + masterProduct.ID)){
    		skip = true;
    		if(masterList['id' + masterProduct.ID] < masterProduct.variants.length - 1){
    			masterList['id' + masterProduct.ID] += 1;
    		}else{
    			//we've seen them all remove the master we don't need it anymore
        		masterList.remove('id' + masterProduct.ID);
    		}
    	}else if(masterProduct.variants.length > 1){
    		masterList.put('id' + masterProduct.ID, 1);
    	}
    }

    if (exportModel.isIncremental) {
        if (product.lastModified < exportModel.lastExported) {
            skip = true;
        }
    }

    // skip offline, product set, product bundle, and variant (variants handled by writeProduct() )
    if (!product.isOnline() || product.isProductSet() || product.isBundle()) {
        skip = true;
    }
    // in case of slicing, include variant master through reverse master lookup, and cache it
    if (product.isVariant() && !skip) {
    	if (masterProduct.isOnline()) {
    		return function outputProductVariant(writeNextCB){
    			writeProduct(masterProduct, parameters, writeNextCB);
    		};
    	}

    	skip = true;
    }
    if (!skip) {
        return function outputProduct(writeNextCB){
            writeProduct(product, parameters, writeNextCB);
        };
    }
}

/**
 * This method will write out any products in the search index, that are allowed by job preferences.
 *
 * @param {dw.catalog.Product} product
 * @param parameters
 * @param {Function} writeNextCB
 */
function writeProduct(product, parameters, writeNextCB){
    var data;

    // output master, or variation group, or simple product
    if (
        (product.isMaster() && parameters.IncludeMasterProduct === true) ||
        (product.isVariationGroup() && parameters.IncludeVariationGroupProduct === true) ||
        (
            !product.isMaster() && !product.isVariationGroup() &&
            !product.isVariant() && parameters.IncludeSimpleProduct === true
        )
    ) {
        var defVariant;
        if (product.isMaster() || product.isVariationGroup()) {
            defVariant = product.getVariationModel().getDefaultVariant();
        }
        data = buildProductData(product, defVariant);
        writeNextCB(data);
    }

    // output child variation groups
    if (product.isMaster() && parameters.IncludeVariationGroupProduct === true) {
        writeChildProducts(product.getVariationModel().getVariationGroups(), product, writeNextCB);
    }

    // output child variants
    if (product.isMaster() && parameters.IncludeVariantProduct === true) {
        writeChildProducts(product.getVariationModel().getVariants(), product, writeNextCB);
    }

    // output variation group's direct variants
    if (product.isVariationGroup() && parameters.IncludeVariantProduct === true) {
        writeChildProducts(product.getVariationModel().getSelectedVariants(), product, writeNextCB);
    }
}

/**
 * @param {dw.util.Collection} childProducts
 * @param {dw.catalog.Product} parentProduct
 * @param {Function} writeNextCB
 */
function writeChildProducts(childProducts, parentProduct, writeNextCB) {
    var childProduct, data;
    for (var indexPosition = 0, itemsLen = childProducts.length; indexPosition < itemsLen; indexPosition++) {
        childProduct = childProducts[indexPosition];
        if (exportModel.isIncremental) {
            if (childProduct.lastModified < exportModel.lastExported) {
                continue;
            }
        }
        if (!childProduct.isOnline())
            continue;
        data = buildProductData(childProduct, parentProduct);
        writeNextCB(data);
    }
}

/**
 * @param {dw.catalog.Product|dw.catalog.Variant} product
 * @param {dw.catalog.Product} defaultProduct Product to use as fallback, such as for pricing
 * @returns {Array<String>}
 */
function buildProductData(product, defaultProduct) {
    var customAttributeValues = getCustomAttribute(product);
    var data = {
        Product: product,
        DefaultProduct: defaultProduct, // master, variation group, or default variant
        ProductLink: require('dw/web/URLUtils').abs('Product-Show', 'pid', product.ID).https(),
        ImageLink: imageLink,
        Images: images,
        StandardPrice: standardPrice,
        OnlineCategories: onlineCategories
    };
    if (customAttributeValues && Object.keys(customAttributeValues).length > 0){
        Object.keys(customAttributeValues).forEach(function (customAttributeValue){
            data[customAttributeValue] = customAttributeValues[customAttributeValue];
        });
    }
    return exportModel.buildRow(data);
}

function write(lines, parameters, stepExecution) {
    var row;
    for (var i = 0; i < lines.length; i++) {
        row = lines.get(i);
        if (typeof(row) === 'function') {
            row(function writeRow(data){
                exportModel.writeRow(data);
            });
        } else {
            exportModel.writeRow(row);
        }
    }
}

function afterStep(success, parameters, stepExecution) {
	exportModel.close();
}

module.exports = {
    beforeStep: beforeStep,
    getTotalCount: getTotalCount,
    read: read,
    process: process,
    write: write,
    afterStep: afterStep
};
