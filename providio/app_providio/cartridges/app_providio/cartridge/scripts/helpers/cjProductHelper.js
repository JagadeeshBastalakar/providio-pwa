'use strict';

/**
 * This Function generates header for csv file
 * @param {object} feedDataObjJson
 * @returns {Array} Header Values Array for CSV file
 */
function generateCSVHeader(feedDataObjJson) {
    var csvHeaderArray = [];

    Object.keys(feedDataObjJson).forEach(function (key, index) {
        csvHeaderArray[index] = feedDataObjJson[key].headerName;
    });

    return csvHeaderArray;
}

/**
 * This Function generates product values for csv file
 * @param {Product} product
 * @param {object} feedDataObjJson
 * @returns {Array} Product Values Array for CSV file
 */
function generateCSVProductArray(product, feedDataObjJson, typeDef) {
    var csvProductArray = [];
    var brandexists, gtinexists, mpnexists = false;
    Object.keys(feedDataObjJson).forEach(function (key, index) {
        var colValue;
        var attributeType = feedDataObjJson[key].attributeType;
        var attributeID = feedDataObjJson[key].attributeId;
        var attributeHeaderName = feedDataObjJson[key].headerName;

        if (attributeType == 'system') {
            colValue = empty(product[attributeID]) ? getAttributeDefaultValue(typeDef, attributeID, attributeType) : product[attributeID];
        } else if (attributeType == 'custom') {
            colValue = empty(product.getCustom()[attributeID]) ? getAttributeDefaultValue(typeDef, attributeID, attributeType) : product.getCustom()[attributeID];
        } else if (attributeType == 'static') {
            colValue = attributeID;
        } else if (attributeType == 'dynamic') {
            colValue = getDynamicFieldValue(product, attributeID);
        }
        else {
            colValue = '';
        }

        if (attributeHeaderName == 'brand' && !empty(colValue)) {
            brandexists = true;
        }
        if (attributeHeaderName == 'gtin' && !empty(colValue)) {
            gtinexists = true;
        }
        if (attributeHeaderName == 'mpn' && !empty(colValue)) {
            mpnexists = true;
        }
        if (attributeHeaderName == 'identifier_exists') {
            if ((brandexists && gtinexists && mpnexists) || (!brandexists && !gtinexists)) {
                colValue = '';
            }
            else if (brandexists && !gtinexists) {
                colValue = 'no';
            }
        }
        csvProductArray[index] = colValue;
    });

    return csvProductArray;
}

/**
 * Adds the column value to the CSV line Array of Product Feed export CSV file
 * @param {dw.catalog.Product} product - SFCC Product
 * @param {Array} csvProductArray - CSV  Array
 * @param {Object} columnValue - Catalog Feed Column
 */
function getDynamicFieldValue(product, attributeID) {
    var URLUtils = require('dw/web/URLUtils');
    var value = '';
    var prices = getPrices(product);

    switch (attributeID) {
        case 'description':
            value = getDescription(product);
            break;
        case 'link':
            value = URLUtils.abs('Product-Show', 'pid', product.ID).toString();
            break;
        case 'image_link':
            value = getProductImage(product, {}) || '';
            break;
        case 'availability':
            value = getAvailability(product) || '';
            break;
        case 'price':
            value = prices.listPrice;
            break;
        case 'sale_price':
            value = prices.salesPrice;
            break;
        case 'categories':
            value = getOnlineSubCats(product) || '';
            break;
        case 'title':
            value = (product.name).split(',').join('');
            var brand = product && product.brand || '';
            if (brand) {
                value = brand + " " + value;
            }
            break;
        case 'summary':
            value = 'summary' in product.custom && 'source' in product.custom.summary && product.custom.summary.source || '';
            break;
        default:
            break;
    }

    return value;
}

/**
 * This Function generates file name for csv file
 * @param {string} filesuffix
 * @param {object} parameters
 * @returns {string} file name
 */
function generateFileName(filesuffix, parameters) {
    var fileName = parameters.FileName;
    fileName = filesuffix ? filesuffix + fileName : fileName;

    return fileName;
}

/**
 * Returns default value for attribute ID if it's value is empty
 *
 * @param typeDef - ObjectTypeDefinition
 * @param attributeID - system/custom attribute ID
 * @param type - system or custom
 * @returns
 */
function getAttributeDefaultValue(typeDef, attributeID, type) {
    var ObjectAttributeDefinition = require('dw/object/ObjectAttributeDefinition');
    var attrDef, attrValue;

    if (type == 'custom') {
        attrDef = typeDef.getCustomAttributeDefinition(attributeID);
    } else {
        attrDef = typeDef.getSystemAttributeDefinition(attributeID);
    }

    if (attrDef.valueTypeCode == ObjectAttributeDefinition.VALUE_TYPE_BOOLEAN) {
        attrValue = false;
    } else {
        attrValue = '';
    }

    return attrValue;
}

/**
 * Calculates the Product's Image Absolute URL
 * @param {dw.catalog.Product} product - Product
 * @param {Object} options View Type
 * @returns {string|null} - Product's Image Absolute URL or null
 */
function getProductImage(product) {
    var imageUrl = null;
    var productImage = product.getImage('large');
    if (productImage) {
        imageUrl = productImage.getAbsURL().toString();
    }

    if (!imageUrl || imageUrl == '') {
        var URLUtils = require('dw/web/URLUtils');
        imageUrl = URLUtils.absStatic('/images/noimagelarge.png');
    }
    return imageUrl;
}

/**
 * Gets Product Assigned Categories
 * @param {dw.catalog.Product} product - Product
 * @returns {string} Product's categories in JSON string
 */
function getOnlineSubCats(product) {
    var onlineCategories = product.getOnlineCategories();
    if (onlineCategories.length === 0) {
        if (product.isVariant()) {
            var pvm = product.variationModel;
            if (pvm) {
                var masterProduct = pvm.getMaster();
                onlineCategories = masterProduct.getOnlineCategories();
            }
        }
    }

    var catArray = [];
    var categoriesItr = onlineCategories.iterator();
    while (categoriesItr.hasNext()) {
        var category = categoriesItr.next();
        var categoryBreadcrumb = category.displayName;
        while (category.parent && category.parent.ID !== 'root') {
            category = category.parent;
            catArray.push(category.displayName);
        }
        if (catArray.length > 0) {
            break;
        }
    }

    if (catArray.length <= 0) {
        return 'No Sub-categories';
    }

    return catArray.join(' > ');
}

/**
 * Return Short and Long Description
 * @param {dw.catalog.Product} product - Product
 * @returns {JSON} JSON of Short and Long Description
 */
function getDescription(product) {
    var description;
    var longDesc = '';
    longDesc = product.getLongDescription();

    if (longDesc) {
        description = longDesc.toString();
    } else {
        // short desc - optional
        var shortDesc = '';
        shortDesc = product.getShortDescription();
        if (shortDesc) {
            description = shortDesc.toString();
        } else {
            description = product.name;
        }
    }

    return description;
}

function getListPrice(priceModel, product) {
    var priceHelper = require('*/cartridge/scripts/helpers/pricing');
    var productHelper = require('*/cartridge/scripts/helpers/productHelpers');
    var productSearchHit = productHelper.getProductSearchHit(product);
    var price = money.NOT_AVAILABLE;
    var priceBook;
    var priceBookPrice;

    if (productSearchHit.getMaxPrice().valueOrNull === null && productSearchHit.getMinPrice()) {
        return productSearchHit.getMinPrice();
    }

    priceBook = priceHelper.getRootPriceBook(priceModel.priceInfo.priceBook);
    priceBookPrice = priceModel.getPriceBookPrice(priceBook.ID);

    if (priceBookPrice.available) {
        return priceBookPrice;
    }

    price = productSearchHit.maxPrice.available ? productSearchHit.getMaxPrice() : productSearchHit.getMinPrice();

    return price;
}

//This function is use for get the Sale Price
function getPrices(product) {
    var priceModel = product.getPriceModel();
    if ((product.master || product.variationGroup) && product.variationModel.variants.length > 0) {
        priceModel = product.variationModel.variants[0].priceModel;
    }

    var listPrice = getListPrice(priceModel, product);
    var salesPrice = priceModel.price;

    if (listPrice && listPrice.available && salesPrice && salesPrice.available && listPrice.compareTo(salesPrice) <= 0) {
        salesPrice = '';
    }

    if (listPrice && listPrice.available) {
        listPrice = listPrice.value;
    }

    if (salesPrice && salesPrice.available) {
        salesPrice = salesPrice.value;
    }

    return {
        listPrice: listPrice,
        salesPrice: salesPrice
    };
}

/**
 * Return Product's Availablity status value
 * @param {dw.catalog.Product} product - Product
 * @returns {string|null} Product's Availablity status
 */
function getAvailability(product) {
    var avm = product.availabilityModel;
    if (avm) {
        var inventoryRecord = avm.inventoryRecord;
        if (inventoryRecord) {
            if (inventoryRecord.perpetual || (inventoryRecord.ATS && inventoryRecord.ATS.value > 0)) {
                return 'in stock';
            }
            if (inventoryRecord.ATS && inventoryRecord.ATS.value < 1) {
                return 'out of stock';
            }
        }
    }

    return 'out of stock';
}

module.exports = {
    generateCSVHeader: generateCSVHeader,
    generateCSVProductArray: generateCSVProductArray,
    generateFileName: generateFileName,
    getProductImage: getProductImage,
    getDescription: getDescription,
    getOnlineSubCats: getOnlineSubCats,
    getAvailability: getAvailability,
    getPrices: getPrices
}