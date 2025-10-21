'use strict';

var LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
var Site = require('dw/system/Site');

function getAccessToken() {
    var logger = require('dw/system/Logger').getLogger('AscendRMS-getAccessToken', 'job');

    var accesTokenService = function () {
        return LocalServiceRegistry.createService('AscendRms.GetAccesToken', {
            createRequest: function (service) {
                service.addHeader('Content-Type', 'application/json');
                var payload = {
                    grant_type: 'client_credentials',
                    audience: 'https://ascend-platform.net',
                    client_secret: Site.getCurrent().getCustomPreferenceValue('ascend_ClientSecret'),
                    client_id: Site.getCurrent().getCustomPreferenceValue('ascend_ClientId')
                };
                return JSON.stringify(payload);
            },
            parseResponse: function (svc, response) {
                return response;
            },
            filterLogMessage: function (msg) {
                return msg;
            }
        });
    };

    var result = accesTokenService().call();

    if (result && result.status === 'OK') {
        var response = JSON.parse(result.getObject().getText());
        logger.info("Access Token Received: {0}", response.access_token);
        return response.access_token;
    } else {
        if (result && result.errorMessage) {
            logger.info("Not able to retrive access token: {0}", result.errorMessage);
        } else {
            logger.info("Not able to retrive access token");
        }
    }

    return null;
}

function sendOrder(order, access_token) {
    var Transaction = require('dw/system/Transaction');
    var Order = require('dw/order/Order');
    var logger = require('dw/system/Logger').getLogger('AscendRMS-sendOrder', 'job');
    var orderHelper = require('~/cartridge/scripts/helpers/ascendOrderHelper');

    logger.info("Start exporting order: {0}", order.orderNo);

    var sendOrderService = function () {
        return LocalServiceRegistry.createService('AscendRms.SendOrder', {
            createRequest: function (service, args, access_token) {
                if (args.dealerId && args.locationId) {
                     service.setURL(service.getURL() + 'dealers/' + args.dealerId + '/locations/' + args.locationId + '/websales');
                }
                service.addHeader('Content-type', 'application/json');
                service.addHeader('Authorization', 'Bearer ' + access_token);
                return JSON.stringify(args);
            },
            parseResponse: function (svc, response) {
                return response;
            },
            filterLogMessage: function (msg) {
                return msg;
            }
        });
    };

    try {
        var ecommerceObj = orderHelper.orderDetails(order);
        var result = sendOrderService().call(ecommerceObj, access_token);

        if (result && result.status === 'OK') {
            var response = JSON.parse(result.getObject().getText());
            Transaction.wrap(function () {
                order.setExportStatus(Order.EXPORT_STATUS_EXPORTED);
                //order.setStatus(Order.ORDER_STATUS_COMPLETED);
                order.addNote('Order export successfull!', '');
            });
            logger.info("Order Exported: {0}", order.orderNo);
        } else {
            // if order is present in OMS, then mark order as exported
            if (result && result.error == 409) {
                Transaction.wrap(function () {
                    order.setExportStatus(Order.EXPORT_STATUS_EXPORTED);
                    //order.setStatus(Order.ORDER_STATUS_COMPLETED);
                    order.addNote('Order already exists in OMS!', result.errorMessage || '');
                });
            } else if (result && result.errorMessage) {
                logger.info("Unable to export order: {0}. Reason: {1}", order.orderNo, result.errorMessage);
                Transaction.wrap(function () {
                    order.addNote('Order Export Failed!', result.errorMessage);
                });
            } else {
                logger.info("dealerID or locationIs is missing", '');
                logger.info("Unable to export order: {0}", order.orderNo);
                Transaction.wrap(function () {
                    order.addNote('Order Export Failed!', '');
                });
            }
        }
    } catch (e) {
        logger.error("Unable to export order: {0}. Reason: {1}", order.orderNo, e);
        if (order) {
            Transaction.wrap(function () {
                order.addNote('Order Export Failed!', 'Error: ' + e.message + '. Stack: '+ e.stack);
            });
        }

        return false;
    }

    return true;
}

module.exports = {
    sendOrder: sendOrder,
    getAccessToken: getAccessToken
};