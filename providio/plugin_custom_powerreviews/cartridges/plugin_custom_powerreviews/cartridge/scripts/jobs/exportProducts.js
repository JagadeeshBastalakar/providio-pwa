/**
 * PowerReviews SFRA
 *
 * ExportProducts Job Implementation
 *
 * Processes and exports a CSV in chunk format. Progress can be seen
 * in job run status
 */
var Status = require('dw/system/Status');
var Catalog = require('dw/catalog');
var File = require('dw/io/File');
var Log = require('dw/system/Logger');
var Site = require('dw/system/Site');
var URLUtils = require('dw/web/URLUtils');
var CustomObjectMgr = require('dw/object/CustomObjectMgr');
var ProductMgr = require('dw/catalog/ProductMgr');
var PowerReviewsFeedHelpers = require('*/cartridge/scripts/helpers/PowerReviewsFeedHelpers');
var FileWriter = require('dw/io/FileWriter');
var CSVStreamWriter = require('dw/io/CSVStreamWriter');
var PowerReviewsSFTPService = require('*/cartridge/scripts/service/powerReviewsSFTPService');

var products;
var fileWriter;
var csvWriter;
var feedDataObjJson;
var headerColumn;
var typeDef;
var csvFile;

/**
 * Initialize readers and writers for job processing
 * @param {Object} parameters job parameters
 * @param {JobStepExecution} stepExecution job step execution
 * @returns {Status} if error returns status
 */
exports.beforeStep = function (parameters) {
    // set locale if passed in the job arguments
    var locale = parameters.Locale;

    // create directory
    var folderFile = new File(File.TEMP + '/PowerReview/Catalog');
    if (!folderFile.exists() && !folderFile.mkdirs()) {
        Log.error('Cannot create TEMP folders {0}', (File.getRootDirectory(File.TEMP).fullPath));
        throw new Error('Cannot create TEMP folders.');
    }

    // create csv stream writer
    var fileName = PowerReviewsFeedHelpers.generateFileName(locale, parameters);
    csvFile = new File(folderFile.fullPath + File.SEPARATOR + fileName);
    fileWriter = new FileWriter(csvFile);
    csvWriter = new CSVStreamWriter(fileWriter, ',');

    products = Catalog.ProductMgr.queryAllSiteProducts();
    
    var feedDataObj = CustomObjectMgr.getCustomObject('PowerreviewsExportProducts', 'powerreviewsFeedData');
    feedDataObjJson = feedDataObj && feedDataObj.custom && 'exportAttributes' in feedDataObj.custom && !empty(feedDataObj.custom.exportAttributes) && JSON.parse(feedDataObj.custom.exportAttributes);

    // writeHeader(csvWriter);
    if (feedDataObjJson) {
        // push Header
        headerColumn = PowerReviewsFeedHelpers.generateCSVHeader(feedDataObjJson);
        csvWriter.writeNext(headerColumn);
    }
    else{
        Log.error('exportAttributes not found');
        throw new Error('exportAttributes not found in feedDataObj.');
    }
};

exports.getTotalCount = function () {
    return products.count;
};

exports.read = function () {
    if (products.hasNext()) {
        return products.next();
    }
};

exports.process = function (product, parameters) {
    if (empty(typeDef)) {
        typeDef = product.describe();
    }
    var masterOffline = parameters.IncludedMasterOfflineProductFeed;
    if ((masterOffline || (!masterOffline && product.isOnline())) && !product.isVariant()) {
        var productLines = [];
        productLines.push(PowerReviewsFeedHelpers.generateCSVProductArray(product, feedDataObjJson, typeDef));

        var variants = product.getVariants().iterator();
        while (variants.hasNext()) {
            var productVariant = variants.next();
            productLines.push(PowerReviewsFeedHelpers.generateCSVProductArray(productVariant, feedDataObjJson, typeDef));
        }
        return productLines;
    }
};

exports.write = function (chunk) {
    for (var i = 0; i < chunk.size(); i++) {
        var productLines = chunk.get(i);
        for (var j = 0; j < productLines.size(); j++) {
            var product = productLines.get(j);
            if (!empty(product)) {
                csvWriter.writeNext(product.toArray());
            }
        }
    }
};

exports.afterChunk = function () {
    fileWriter.flush();
};

exports.afterStep = function () {
    csvWriter.close();
    fileWriter.close();
    products.close();

    try {
        var svc = PowerReviewsSFTPService.get();
        svc.setThrowOnError();
        svc.setOperation('putBinary', [csvFile.name, csvFile]);
        svc.call();
        csvFile.remove();
    } catch (error) {
        Log.error('Enable to Establish PowerReviewFTP connection');
        throw new Error('Enable to Establish PowerReviewFTP connection.');
    }
    
};