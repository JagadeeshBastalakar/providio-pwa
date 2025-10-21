'use strict';

var Logger = require('dw/system/Logger');
var Status = require('dw/system/Status');
var File = require('dw/io/File');
var FileWriter = require('dw/io/FileWriter');
var CSVStreamWriter = require('dw/io/CSVStreamWriter');
var ProductMgr = require('dw/catalog/ProductMgr');
var CustomObjectMgr = require('dw/object/CustomObjectMgr');

var googleHelpers = require('~/cartridge/scripts/googlefeed/helpers/googleHelpers');

var productsIter;
var fileWriter;
var csvWriter;
var headerColumn;
var typeDef;
var feedDataObjJson;
var processedAll = true;
var chunks = 0;
var crunchyRollCustomization;
var count = 0;

/**
 * Executed Before Processing of Chunk and Validates all required fields
 */
exports.beforeStep = function (parameters) {
    // set locale if passed in the job arguments
    var locale = parameters.Locale;
    crunchyRollCustomization = parameters.crunchyRollCustomization;
    var filesuffix;
    if (locale) {
        var localeStatus = request.setLocale(locale);
        filesuffix = localeStatus ? '-' + locale.substring(0, 2) : false;
    }

    // create directory
    var folderFile = new File(File.TEMP + '/Google/Catalog');
    if(crunchyRollCustomization){
        folderFile = new File(File.IMPEX + '/Google/Catalog');
    }
    if (!folderFile.exists() && !folderFile.mkdirs()) {
        Logger.info('Cannot create TEMP folders {0}', (File.getRootDirectory(File.TEMP).fullPath));
        throw new Error('Cannot create TEMP folders.');
    }

    // create csv stream writer
    var fileName = googleHelpers.generateFileName(filesuffix, parameters);
    var csvFile = new File(folderFile.fullPath + File.SEPARATOR + fileName);
    fileWriter = new FileWriter(csvFile);
    csvWriter = new CSVStreamWriter(fileWriter, '\t');

    var feedDataObj = CustomObjectMgr.getCustomObject('FeedDataExport', 'GoogleProductFeed');
    feedDataObjJson = JSON.parse(feedDataObj.custom.exportAttributes);

    // push Header
    headerColumn = googleHelpers.generateCSVHeader(feedDataObjJson);
    csvWriter.writeNext(headerColumn);

    // push Products
    productsIter = ProductMgr.queryAllSiteProducts();
};

/**
 * Executed Before Processing of Chunk and Return total products processed
 * @returns {number} products count
 */
exports.getTotalCount = function () {
    Logger.info('Processed products {0}', productsIter.count);
    return productsIter.count;
};

/**
 * Returns a single product to processed
 * @returns {dw.catalog.Product} product - Product
 */
exports.read = function () {
    if (productsIter.hasNext()) {
        return productsIter.next();
    }
};

/**
 * Process product and returns required field in array
 * @param {dw.catalog.Product} product - Product
 * @returns {Array} csvProductArray : Product Details
 */
exports.process = function (product) {
    // get attribute definitions of store object
    if (empty(typeDef)) {
        typeDef = product.describe();
    }
    if (crunchyRollCustomization) {
        var avm = product.availabilityModel;
        var classificationCategory = product.classificationCategory;
        var productCheck = false;
        var primaryCategory = product.primaryCategory;
        if (avm && (avm.availabilityStatus == 'IN_STOCK' || avm.availabilityStatus == 'PREORDER') && !product.custom.isGoogleProductFeedExcluded && (classificationCategory || primaryCategory)){
            productCheck = true;
        }
        if (!(product.online && productCheck)) {
            return;
        } else {
            var csvProductArray = googleHelpers.generateCSVProductArray(product, feedDataObjJson, typeDef);
            count++;
            return csvProductArray;
        }
    } else if (product.variant && !product.custom.isGoogleProductFeedExcluded) {
            var csvProductArray = googleHelpers.generateCSVProductArray(product, feedDataObjJson, typeDef);
            return csvProductArray;
    }
};

/**
 * Writes a single product to file
 * @param {dw.util.List} lines to write
 */
exports.write = function (lines) {
    for (var i = 0; i < lines.size(); i++) {
        csvWriter.writeNext(lines.get(i).toArray());
    }
};

/**
 * Executes after processing of every chunk
 */
exports.afterChunk = function () {
    chunks++;
    Logger.info('Chunk {0} processed successfully', chunks);
};

/**
 * Executes after processing all the chunk and returns the status
 * @returns {Object} OK || ERROR
 */
exports.afterStep = function () {
    productsIter.close();
    fileWriter.flush();
    csvWriter.close();
    fileWriter.close();

    if (processedAll) {
        Logger.info('Export Product Feed Successful');
        Logger.info('products Exported count :'+ count);
        return new Status(Status.OK, 'OK', 'Export Product Feed Successful');
    }

    throw new Error('Could not process all the products');
};
