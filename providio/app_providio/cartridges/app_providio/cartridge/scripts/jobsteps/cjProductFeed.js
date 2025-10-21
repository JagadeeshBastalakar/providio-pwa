'use strict';

var productsIter;
var fileWriter;
var csvWriter;

/**
 * Executed Before Processing of Chunk and Validates all required fields
 */
exports.beforeStep = function (parameters) {
    var Logger = require('dw/system/Logger');
    var File = require('dw/io/File');
    var FileWriter = require('dw/io/FileWriter');
    var CSVStreamWriter = require('dw/io/CSVStreamWriter');
    var ProductMgr = require('dw/catalog/ProductMgr');
    var CustomObjectMgr = require('dw/object/CustomObjectMgr');
    var cjProductHelper = require('app_providio/cartridge/scripts/helpers/cjProductHelper.js')
    // set locale if passed in the job arguments
    var locale = parameters.Locale;
    var filesuffix;

    var headerColumn;
    var feedDataObjJson;
    if (locale) {
        var localeStatus = request.setLocale(locale);
        filesuffix = localeStatus ? locale.substring(0, 2) + '-' : false;
    }

    // create directory
    var folderFile = new File(File.TEMP + '/CJ/Catalog');
    if (!folderFile.exists() && !folderFile.mkdirs()) {
        Logger.info('Cannot create TEMP folders {0}', (File.getRootDirectory(File.TEMP).fullPath));
        throw new Error('Cannot create TEMP folders.');
    }

    // create csv stream writer
    var fileName = cjProductHelper.generateFileName(filesuffix, parameters);
    var csvFile = new File(folderFile.fullPath + File.SEPARATOR + fileName);
    fileWriter = new FileWriter(csvFile);
    csvWriter = new CSVStreamWriter(fileWriter, '\t');

    var feedDataObj = CustomObjectMgr.getCustomObject('CjFeedDataExport', 'commissionFeedData');
    feedDataObjJson = feedDataObj && feedDataObj.custom && 'exportAttributes' in feedDataObj.custom && JSON.parse(feedDataObj.custom.exportAttributes);

    if (feedDataObjJson) {
        // push Header
        headerColumn = cjProductHelper.generateCSVHeader(feedDataObjJson);
        csvWriter.writeNext(headerColumn);
    }


    // push Products
    productsIter = ProductMgr.queryAllSiteProducts();

};

/**
 * Executed Before Processing of Chunk and Return total products processed
 * @returns {number} products count
 */
exports.getTotalCount = function () {
    var Logger = require('dw/system/Logger');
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
    var typeDef;
    var cjProductHelper = require('app_providio/cartridge/scripts/helpers/cjProductHelper.js')
    if(!(product.online && product.searchable)){
        return;
    }
    
    // get attribute definitions of store object
    if (empty(typeDef)) {
        typeDef = product.describe();
    }

    var productHelper = require('*/cartridge/scripts/helpers/productHelpers');
    var productSearchHit = productHelper.getProductSearchHit(product);
    var variantsCollection = productSearchHit.getRepresentedProducts();
    if (variantsCollection.isEmpty()) {

        var csvProductArray = cjProductHelper.generateCSVProductArray(product, feedDataObjJson, typeDef);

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
    var Logger = require('dw/system/Logger');
    var chunks = 0;
    chunks++;
    Logger.info('Chunk {0} processed successfully', chunks);
};

/**
 * Executes after processing all the chunk and returns the status
 * @returns {Object} OK || ERROR
 */
exports.afterStep = function () {
    var Logger = require('dw/system/Logger');
    var Status = require('dw/system/Status');
    productsIter.close();
    fileWriter.flush();
    csvWriter.close();
    fileWriter.close();
    var processedAll = true;

    if (processedAll) {
        Logger.info('Export Product Feed Successful');
        return new Status(Status.OK, 'OK', 'Export Product Feed Successful');
    }

    throw new Error('Could not process all the products');
};