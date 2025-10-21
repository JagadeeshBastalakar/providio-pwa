'use strict';

var URLUtils = require('dw/web/URLUtils');
var Logger = require('dw/system/Logger');
var File = require('dw/io/File');
var Money = require('dw/value/Money');
var ObjectAttributeDefinition = require('dw/object/ObjectAttributeDefinition');

// This funtion helps to create categories for PR products.
function getAllCategories(category, categories) {
    if(category && category.ID !== 'root')
    {
        categories.push(category && category.displayName);
        getAllCategories(category.parent, categories);
    }
    
    return categories;
}

/**
 * Adds the column value to the CSV line Array of Product Feed export CSV file
 * @param {dw.catalog.Product} product - SFCC Product
 * @param {Array} csvProductArray - CSV  Array
 * @param {Object} columnValue - Catalog Feed Column
 */
function getDynamicFieldValue(product, attributeID) {
    var value = '';
    var prices = getPrices(product);
    var masterProductID = product.getID();
    if (product.variant) {
        masterProductID = product.masterProduct.getID();
    }
    var secondaryCategory = require('dw/system/Site').getCurrent().getCustomPreferenceValue('secondaryCategory');
    var category;
    if (product) {
        category = !(product.variant) ? product.classificationCategory ? product.classificationCategory : product.primaryCategory : product.primaryCategory;
    }

    var categories = [];
    categories = getAllCategories(category, categories);
    var allCategories = categories.length > 0 ? categories.reverse().join(' > ') : secondaryCategory ? secondaryCategory : '';

    switch (attributeID) {
        case 'summary':
            value = 'summary' in product.custom && 'source' in product.custom.summary && product.custom.summary.source || '';
            break;
        case 'availability':
            value = getAvailability(product) || '';
            break;
        case 'price':
            value = prices.listPrice;
            break;
        case 'name':
            value = product.getName().split(',').join('');
            break;
        case 'longDescription':
            value = product.getLongDescription();
            value = !empty(value) && 'markup' in value ? value.markup.replace(/,/g, '') : value;
            break;
        case 'image_link':
            value = getProductImage(product, {}) || '';
            break;
        case 'category':
            value = allCategories;
            break;
        case 'ID':
            value = URLUtils.https('Product-Show', 'pid', masterProductID);
            break;
        case 'page_ID':
            value = product.variant ? product.masterProduct.ID : product.ID; 
            break;
        case 'manufacturerSKU':
            value = product.getManufacturerSKU();
            break;
        case 'variant':
            value = product.variant ? product.ID : null;
            break;
        default:
            break;
    }

    return value;
}

/**
 * Adds the column value to the CSV line Array of Product Feed export CSV file
 * @param {dw.catalog.Product} product - SFCC Product
 * @param {Array} csvProductArray - CSV  Array
 * @param {Object} columnValue - Catalog Feed Column
 */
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
                return 'true';
            }
            if (inventoryRecord.ATS && inventoryRecord.ATS.value < 1) {
                return 'false';
            }
        }
    }

    return 'false';
}

//This function is use for get the Sale Price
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

/**
 * Returns default value for attribute ID if it's value is empty
 *
 * @param typeDef - ObjectTypeDefinition
 * @param attributeID - system/custom attribute ID
 * @param type - system or custom
 * @returns
 */
function getAttributeDefaultValue(typeDef, attributeID, type) {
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
        imageUrl = URLUtils.absStatic('/images/noimagelarge.png');
    }
    return imageUrl;
}

/**
 * Gets the review provider from sitepreference
 *
 * @return {string} - review provider.
 */
exports.generateCSVHeader = function (feedDataObjJson) {

    var csvHeaderArray = [];

    Object.keys(feedDataObjJson).forEach(function (key, index) {
        csvHeaderArray[index] = feedDataObjJson[key].headerName;
    });

    return csvHeaderArray;
}

exports.generateCSVProductArray = function (product, feedDataObjJson, typeDef) {
    var csvProductArray = [];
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
        csvProductArray[index] = colValue;
    });

    return csvProductArray;
}

/**
 * This Function generates file name for csv file
 * @param {string} filesuffix
 * @param {object} parameters
 * @returns {string} file name
 */
exports.generateFileName = function (filesuffix, parameters) {
    var fileName = parameters.FileName;
    var fileExtension = parameters.fileExtension;
    fileName = filesuffix ? fileName + filesuffix : fileName;
    fileName = fileName + fileExtension;
    return fileName;
}
