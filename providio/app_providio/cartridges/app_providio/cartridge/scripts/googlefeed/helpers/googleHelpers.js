'use strict';

var URLUtils = require('dw/web/URLUtils');
var Logger = require('dw/system/Logger');
var File = require('dw/io/File');
var money = require('dw/value/Money');
var ObjectAttributeDefinition = require('dw/object/ObjectAttributeDefinition');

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

    Object.keys(feedDataObjJson).forEach(function (key, index) {
        var colValue;
        var attributeType = feedDataObjJson[key].attributeType;
        var attributeID = feedDataObjJson[key].attributeId;

        if (attributeType == 'system') {
            colValue = empty(product[attributeID]) ? getAttributeDefaultValue(typeDef, attributeID, attributeType) : product[attributeID];
        } else if (attributeType == 'custom') {
            colValue = empty(product.getCustom()[attributeID]) ? getAttributeDefaultValue(typeDef, attributeID, attributeType) : product.getCustom()[attributeID];
        } else if (attributeType == 'static') {
            colValue = attributeID;
        } else if (attributeType == 'dynamic') {
            colValue = getDynamicFieldValue(product, attributeID);
        } else {
            colValue = '';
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
        // Appending the brand name with the product title.
        case 'title':
            value = (product.name).split(',').join('');
            var brand = product && product.brand || '';
            if (brand) {
                value = brand + " " + value;
            }
            break;
        case 'crAvailability':
            value = getCrAvailability(product);
            break;
        case 'crListPrice':
            value = getCrPrice(product).listPrice;
            break;
        case 'crSalePrice':
            value = getCrPrice(product).salesPrice;
            break;
        case 'condition':
            value = "new";
            break;
        case 'gender':
            value = "unisex";
            break;
        case 'age_group':
            value = "adult";
            break;
        case 'availabilityDate':
            value = getStreetDate(product);
            break;
        case 'size':
            value = getSizeValue(product);
            break;
        case 'adult':
            value = getAdultValue(product);
            break;
        case 'backupId':
            value = getBackUpId(product);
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
    var Site = require('dw/system/Site');

    var siteID = Site.current.ID;
    var fileFormat = parameters.FileFormat ? '.' + parameters.FileFormat : '.csv';
    var name = 'Google-Catalog-';

    var fileName = filesuffix ? name + siteID + filesuffix + fileFormat : name + siteID + fileFormat;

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

/**
 * Return Product's ATS value
 * @param {dw.catalog.Product} product - Product
 * @returns {number} Product's ATS value
 */
function getATSValue(product) {
    var avm = product.availabilityModel;
    if (avm) {
        var inventoryRecord = avm.inventoryRecord;
        if (inventoryRecord) {
            if (inventoryRecord.perpetual) {
                return 999999;
            }
            if (inventoryRecord.ATS) {
                return inventoryRecord.ATS.value;
            }
        }
    }

    return 0;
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
        listPrice = [listPrice.currencyCode, listPrice.value].join(' ');
    }

    if (salesPrice && salesPrice.available) {
        salesPrice = [salesPrice.currencyCode, salesPrice.value].join(' ');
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

/**
 * Returns All Variation Attributes
 * @param {dw.catalog.Product} product - Product
 * @returns {JSON} JSON of all the variation attributes and values of product
 */
function getAllVariationAttrs(product) {
    var customJSON = {};
    var pvm = product.getVariationModel();
    var variationAttrs = pvm ? pvm.productVariationAttributes : null;
    if (variationAttrs && (product.isVariant() || product.isVariationGroup())) {
        Object.keys(variationAttrs).forEach(function (key) {
            var varValue = this.getVariationValue(product, variationAttrs[key]);
            customJSON[variationAttrs[key].attributeID] = varValue ? varValue.displayValue : '';
        }, pvm);

        return customJSON;
    } else if (variationAttrs && product.isMaster()) {
        Object.keys(variationAttrs).forEach(function (index1) {
            var attrValueArray = [];
            var attrValues = this.getAllValues(variationAttrs[index1]);
            Object.keys(attrValues).forEach(function (index2) {
                this.push(attrValues[index2].displayValue);
            }, attrValueArray);
            customJSON[variationAttrs[index1].attributeID] = attrValueArray.join('|');
        }, pvm);

        return customJSON;
    }

    return customJSON = {
        'size': '',
        'color': '',
        'widthGroup': ''
    };
}

/**
 * Function to get the size of a product
 */
function getSizeValue(product) {
    var size = product.custom && product.custom.size ? product.custom.size : '';
    var value = '';
    switch (size) {
        case 'Small':
            value = 'S';
            break;
        case 'Large':
            value = 'L';
            break;
        case 'Medium':
            value = 'M';
            break;
        case 'X-Large':
            value = 'XL';
            break;
        case 'XX-Large':
            value = '2XL';
            break;
        default:
            break;
    }
    return value;
}

/**
 * Function to get the adult value of a product
 */
function getAdultValue(product){
    var value = 'no';
    if(product.custom && product.custom.tvRating && product.custom.tvRating == "TV-MA"){
        value ='yes';
    }
    return value;
}

/**
 * Function to get the street date of a product
 */
function getStreetDate(product){
    var value = '';
    if(product.custom && product.custom.streetDate){
        value = product.custom.streetDate.toISOString().split('.')[0] + '+00:00';
    }
    return value;
}

/**
 * Function to get the promo price for a product
 */
function getPromoPrice(product,apiProduct, productId){
    var PromotionMgr = require('dw/campaign/PromotionMgr');
    var Money = require('dw/value/Money');
    var productHelper = require('*/cartridge/scripts/helpers/productHelpers');
    var priceHelper = require('*/cartridge/scripts/helpers/pricing');
    var collections = require('*/cartridge/scripts/util/collections');
    var ArrayList = require('dw/util/ArrayList');
    var options =  productHelper.getConfig(apiProduct, productId);
    var promotionPrice = new Money(0,session.getCurrency().getCurrencyCode());
    var promotions =  PromotionMgr.getActivePromotions().getProductPromotions(product);
    var productPromotions = new ArrayList();
    collections.forEach(promotions, function (promotion) {
        var customerGroups = promotion.customerGroups;
        var customerGroupCheck = false;
        collections.forEach(customerGroups, function (customerGroup) {
            if(customerGroup.ID == "Everyone"){
                customerGroupCheck = true;
            }
        });
        if(!promotion.basedOnCoupon && customerGroupCheck){
            productPromotions.push(promotion);
        }
    });
    if(productPromotions.length >0){
        promotionPrice = priceHelper.getPromotionPrice(options.apiProduct, productPromotions, options.optionModel);
    }
    return promotionPrice;
};

/**
 * Function to get the availability status for the cruchyroll products
 */
function getCrAvailability(product){
    var avm = product.availabilityModel;
    return avm.availabilityStatus.toLowerCase();
}

/**
 * Function to get the sale price or promo price for the cruchyroll products
 */
function getCrPrice(product){
    var priceModel = product.getPriceModel();
    var ProductMgr = require('dw/catalog/ProductMgr');
    var productHelper = require('*/cartridge/scripts/helpers/productHelpers');
    var productSearchHit = productHelper.getProductSearchHit(product);
    var apiProduct = ProductMgr.getProduct(product.ID);
    var productId = {
        pid: product.ID
    };
    if ((product.master || product.variationGroup) && productSearchHit.getRepresentedProducts().length > 0) {
        priceModel = product.variationModel.variants[0].priceModel;
    }

    var listPrice = getListPrice(priceModel, product);
    var salesPrice = priceModel.price;

    if (listPrice && listPrice.available && salesPrice && salesPrice.available && listPrice.compareTo(salesPrice) <= 0) {
        salesPrice = '';
    }

    var currencyCode;
    if (listPrice && listPrice.available) {
        currencyCode = listPrice.currencyCode;
        listPrice = [listPrice.value, listPrice.currencyCode].join(' ');
    }
    var salePriceValue = 0;
    if (salesPrice && salesPrice.available) {
        salePriceValue = salesPrice.value;
        salesPrice = [salesPrice.value, salesPrice.currencyCode].join(' ');
    }
    var promoPrice = getPromoPrice(product,apiProduct, productId);
    if(promoPrice > 0 && salePriceValue > 0 && promoPrice < salePriceValue){
        salesPrice = [promoPrice, currencyCode].join(' ');
    }else if(salePriceValue == 0 && promoPrice > 0){
        salesPrice = [promoPrice, currencyCode].join(' ');
    }

    return {
        listPrice: listPrice,
        salesPrice: salesPrice
    };
}

/**
 * Function to get the backUp ID or ID for the cruchyroll products
 */
function getBackUpId(product) {
    var backupId = 'backupId' in product.custom && product.custom.backupId ? product.custom.backupId : product.ID;
    return backupId;
}

module.exports = {
    generateCSVHeader: generateCSVHeader,
    generateCSVProductArray: generateCSVProductArray,
    generateFileName: generateFileName,
    getProductImage: getProductImage,
    getAllVariationAttrs: getAllVariationAttrs,
    getDescription: getDescription,
    getATSValue: getATSValue,
    getOnlineSubCats: getOnlineSubCats,
    getAvailability: getAvailability,
    getPrices: getPrices
};

