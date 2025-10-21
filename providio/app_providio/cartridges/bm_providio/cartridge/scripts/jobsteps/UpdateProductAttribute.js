/* eslint-disable no-param-reassign */
/* eslint-disable consistent-return */
'use strict';

var Logger = require('dw/system/Logger');
var Status = require('dw/system/Status');
var Calendar = require('dw/util/Calendar');
var ProductMgr = require('dw/catalog/ProductMgr');
var Transaction = require('dw/system/Transaction');

var productsIter;
var chunks = 0;
var processedAll = true;


/**
 * Executed Before Processing of Chunk and Validates all required fields
 */
function beforeStep() {
    productsIter = ProductMgr.queryAllSiteProducts();
}

/**
 * Executed Before Processing of Chunk and Return total products processed
 * @returns {number} products count
 */
function getTotalCount() {
    Logger.info('Processed products {0}', productsIter.count);
    return productsIter.count;
}

/**
 * Returns a single product to processed
 * @returns {dw.catalog.Product} product - Product
 */
function read() {
    if (productsIter.hasNext()) {
        return productsIter.next();
    }
}

/**
 * Process product and returns required field in array
 * @param {dw.catalog.Product} product - Product
 */
function process(product) {
    try {
        if (product.ID == "ACC-00455" && 'streetDate' in product.custom && product.custom.streetDate != null) {
            var productStreetDate = product.custom.streetDate;
            var todayCalendar = new Calendar();
            var streetDateCalendar = new Calendar(productStreetDate);
            var maxNewRangeCalendar = new Calendar(productStreetDate);

            // preOrderCheckCalendar.add(Calendar.DAY_OF_MONTH, -4);
            maxNewRangeCalendar.add(Calendar.DAY_OF_MONTH, 60);

            Transaction.wrap(function () {
                if (todayCalendar.compareTo(streetDateCalendar) < 0) {
                    product.custom.preorderFlag = true;
                    product.custom.isNew = false;
                } else if (todayCalendar.compareTo(streetDateCalendar) >= 0 && todayCalendar.compareTo(maxNewRangeCalendar) < 0) {
                    product.custom.isNew = true;
                    product.custom.preorderFlag = false;
                } else {
                    product.custom.preorderFlag = false;
                    product.custom.isNew = false;
                }
            });
        }
    } catch (e) {
        processedAll = false;
        Logger.info('Not able to process product {0} having error : {1}', product.ID, e.toString());
    }
}

/**
 * Writes a single product to file
 * @param {dw.util.List} lines to write
 */
function write() {
    // Nothing to write
}

/**
 * Executes after processing of every chunk
 */
function afterChunk() {
    chunks++;
    Logger.info('Chunk {0} processed successfully', chunks);
}

/**
 * Executes after processing all the chunk and returns the status
 * @returns {Object} OK || ERROR
 */
function afterStep() {
    productsIter.close();
    if (processedAll) {
        Logger.info('Updating Product Attributes Successful');
        return new Status(Status.OK, 'OK', 'Product Attributes Updation Successful');
    }
    throw new Error('Could not process all the products');
}

module.exports = {
    beforeStep: beforeStep,
    getTotalCount: getTotalCount,
    read: read,
    process: process,
    write: write,
    afterChunk: afterChunk,
    afterStep: afterStep
};
