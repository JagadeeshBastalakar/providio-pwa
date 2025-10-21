'use strict';

var Status = require('dw/system/Status');
var logger = require('dw/system/Logger').getLogger('ascend', 'order-export');

var serviceHelper = require('~/cartridge/scripts/helpers/ascendServiceHelper');
var periodDates = require('~/cartridge/scripts/helpers/getPeriodDates');

var ordersToExport;
var access_token;
var count = 0;
var errorCount = 0;
var closeIterator = false;

exports.beforeStep = function (parameters) {
    var OrderMgr = require('dw/order/OrderMgr');
    var Order = require('dw/order/Order');

    // return if order export is not enabled
    if (!dw.system.Site.getCurrent().getCustomPreferenceValue('ascend_EnableOrderExport')) {
        logger.error('Ascend order export preference is not enabled');
        return new Status(Status.ERROR, 'Ascend order export preference is not enabled');
    }

    switch (parameters.ProcessOrdersBy) {
        case 'ByOrderNumber':
            ordersToExport = new dw.util.ArrayList();
            var orderNumber = parameters.OrderNumber;

            // get order by order number
            if (orderNumber) {
                var order = OrderMgr.getOrder(orderNumber);
                if (!order) {
                    logger.error('Order {0} not found.', orderNumber);
                } else {
                    if ((order.status == Order.ORDER_STATUS_NEW || order.status == Order.ORDER_STATUS_OPEN) && order.exportStatus != Order.EXPORT_STATUS_EXPORTED) {
                        ordersToExport.add(order);
                    } else {
                        logger.error('Cannot export order {0}.', order.orderNo);
                    }
                }
            }
            count = ordersToExport.length;
            ordersToExport = ordersToExport.iterator();
            break;
        case 'ByMultipleOrderNumbers':
            ordersToExport = new dw.util.ArrayList();
            var OrderNumbersFileLocation = parameters.MultipleOrderNumbersFileLocation;

            if (OrderNumbersFileLocation) {
                var filePath = [IO.File.IMPEX, OrderNumbersFileLocation].join(IO.File.SEPARATOR);
                var csvFile = new IO.File(filePath);
                var fileReader = new IO.FileReader(csvFile);
                var csvReader = new IO.CSVStreamReader(fileReader, ',', '"', 1);
                var allLines = csvReader.readAll().iterator();

                while (allLines.hasNext()) {
                    var line = allLines.next();
                    if (!empty(line)) {
                        var order = OrderMgr.getOrder(line[0]);
                        if (!order) {
                            logger.error('Order {0} not found.', orderNumber);
                        } else {
                            if ((order.status == Order.ORDER_STATUS_NEW || order.status == Order.ORDER_STATUS_OPEN) && order.exportStatus != Order.EXPORT_STATUS_EXPORTED) {
                                ordersToExport.add(order);
                            } else {
                                logger.error('Cannot export order {0}.', order.orderNo);
                            }
                        }
                    }
                }
            }
            count = ordersToExport.length;
            ordersToExport = ordersToExport.iterator();
            break;
        case 'ByDateHoursRange':
            var dates = periodDates.get(parameters);
            var query = 'creationDate >= {0} AND creationDate <= {1} AND (status = {0} OR status = {1}) AND exportStatus != {2}';
            ordersToExport = OrderMgr.queryOrders(query, 'orderNo DESC', dates[0], dates[1], Order.ORDER_STATUS_NEW, Order.ORDER_STATUS_OPEN, Order.EXPORT_STATUS_EXPORTED);
            count = ordersToExport.count;
            closeIterator = true;
            break;
        default:
            var query = '(status = {0} OR status = {1}) AND exportStatus != {2}';
            ordersToExport = OrderMgr.searchOrders(query, 'orderNo DESC', Order.ORDER_STATUS_NEW, Order.ORDER_STATUS_OPEN, Order.EXPORT_STATUS_EXPORTED);
            count = ordersToExport.count;
            closeIterator = true;
            break;
    }

    // return if no orders found
    if (count <= 0) {
        logger.error('No orders found to export');
        return new Status(Status.ERROR, 'NO_ORDERS_FOUND');
    }

    // get access token call
    access_token = serviceHelper.getAccessToken();
    if (access_token) {
        logger.info("Access Token Received: {0}", access_token);
    } else {
        logger.error("Not able to retrive access token");
        return new Status(Status.ERROR, 'Not able to retrive access token');
    }
};

exports.getTotalCount = function () {
    return count;
};

exports.read = function () {
    if (ordersToExport.hasNext()) {
        return ordersToExport.next();
    }
};

exports.process = function (order) {
    try {
        if (!serviceHelper.sendOrder(order, access_token)) {
            errorCount++;
        }
    } catch (e) {
        errorCount++;
        logger.info("Unable to export order: {0}. Reason: {1}", order.orderNo, e);
    }
};

exports.write = function (chunk) {

};

exports.afterChunk = function () {

};

exports.afterStep = function () {
    if (errorCount > 0) {
        logger.error("{0} orders exported of {1}", count - errorCount, count);
        return new Status(Status.ERROR, 'Only {0} orders exported of {1}', errorCount, count);
    }
    if (closeIterator) {
        ordersToExport.close();
    }
    return new Status(Status.OK, 'All {0} orders exported', count);
};