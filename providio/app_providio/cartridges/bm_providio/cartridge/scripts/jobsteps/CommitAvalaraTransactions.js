'use strict';

var dwsystem = require('dw/system');
var Status = dwsystem.Status;
var Logger = dwsystem.Logger;
var Transaction = dwsystem.Transaction;
var Site = dwsystem.Site;

var dwutil = require('dw/util');
var Calendar = dwutil.Calendar;

var dworder = require('dw/order');
var Order = dworder.Order;
var OrderMgr = dworder.OrderMgr;
var log = Logger.getLogger('CommitAvalaraTransactions', 'general');

var CommitTransactionModel = require('*/cartridge/models/commitTransactionModel');
var avaTaxClient = require('*/cartridge/scripts/avaTaxClient');

var ordersFound,
    count,
    chunks = 0,
    settingsObject;

/**
 * Marks a transaction by changing its status to 'Committed'.
 * @param {string} orderNo - DW order number of the transaction to be committed
 * @returns {*} A response object that contains information about the committed transaction
 */
function commitDocument(orderNo) {
    try {
        var companyCode = settingsObject.companyCode || '';
        var transactionCode = orderNo;
        var commitTransactionModel = new CommitTransactionModel.CommitTransactionModel();
        var documentType = 'SalesInvoice';
        commitTransactionModel.commit = true;
        var svcResponse = avaTaxClient.commitTransaction(companyCode, transactionCode, commitTransactionModel, documentType);

        return svcResponse;
    } catch (e) {
        log.warn('[AvaTax | Commit document failed with error - {0}. File - AvaTax.js~commitDocument]', e.message);
        return {
            error: true,
            message: 'Document commit failed'
        };
    }
}

/**
 * Commits a transaction on AvaTax with a certain order number
 * @param {string} orderno - DW order number of the transaction to be committed
 * @param {dw.order.Order} order - DW order number of the transaction to be committed
 * @returns {*} A response object that contains information about the committed transaction
 */
function commitTransaction(orderno, order) {
    var res = null;
    var message = '';

    try {
        if (!order) {
            message = 'Order not found in Business Manager.';
            res = {
                success: false,
                message: message
            };
        } else {
            var svcResponse = commitDocument(orderno);
            if (svcResponse.error || svcResponse.message || svcResponse.errorMessage) {
                message = 'Unsuccessful. Service response below:';
                res = {
                    success: true,
                    message: message,
                    svcResponse: svcResponse
                };
            } else {
                message = 'Successful. Service response below:';
                res = {
                    success: true,
                    message: message,
                    svcResponse: svcResponse
                };
            }
        }
    } catch (e) {
        log.warn('There was a problem commiting the transaction - ' + orderno + '. Error - ' + e.message);
        res = {
            success: false,
            message: 'There was a problem commiting the transaction - ' + orderno + '. Please check logs.'
        };
    }

    if (res == null) {
        res = {
            success: false,
            message: 'There was a problem commiting the transaction. Please check logs.'
        };
    }

    return res;
}

/**
 * Executed Before Processing of Chunk
 * @param {Object} parameters job step parameters
 */
exports.beforeStep = function (parameters) {
    settingsObject = JSON.parse(Site.getCurrent().getCustomPreferenceValue('ATSettings'));

    var getCalendarInCurrentSystemTimeZone = function (date) {
        var timeZone = Site.getCurrent().getTimezone();
        var calendar = new Calendar();

        // set time zone
        calendar.setTimeZone(timeZone);

        // set date
        if (date) {
            calendar.setTime(new Date(date));
        } else {
            calendar.setTime(new Date());
        }

        return calendar;
    };

    var calendar = getCalendarInCurrentSystemTimeZone();
    var to = calendar.getTime();
    // go 'x' hours back
    calendar.add(Calendar.HOUR_OF_DAY, parseInt(parameters.Hours, 10) * (-1));
    var from = calendar.getTime();

    var query = 'creationDate >= {0} AND creationDate <= {1} AND (status != {2} OR status != {3})';
    ordersFound = OrderMgr.searchOrders(query, 'orderNo DESC', from, to, Order.ORDER_STATUS_CREATED, Order.ORDER_STATUS_FAILED);
    count = ordersFound.count;
};

/**
 * Executed Before Processing of Chunk and Return total number of order records
 * @returns {number} Orders count
 */
exports.getTotalCount = function () {
    log.info('Processed Orders {0}', count);
    return count;
};

/**
 * Returns a single order to processed
 * @returns {dw.order.Order} order - Order
 */
exports.read = function () {
    if (ordersFound.hasNext()) {
        return ordersFound.next();
    }
    return '';
};

/**
 * Process order and returns required field in array
 * @param {dw.order.Order} order - Order
 */
exports.process = function (order) {
    Transaction.begin();

    try {
        commitTransaction(order.orderNo, order);
    } catch (e) {
        log.fatal('Error in commiting avalara transaction for order#: {0} , error message {1}, error description {2}', order.orderNo, e.message, e.stack);
    }

    Transaction.commit();
};

/**
 * Writes a single order to file
 */
exports.write = function () {

};

/**
 * Executes after processing of every chunk
 */
exports.afterChunk = function () {
    chunks++;
    log.info('Chunk {0} processed successfully', chunks);
};

/**
 * Executes after processing all the chunk and returns the status
 * @returns {Object} OK || ERROR
 */
exports.afterStep = function () {
    return new Status(Status.OK, 'OK', 'successfull');
};
