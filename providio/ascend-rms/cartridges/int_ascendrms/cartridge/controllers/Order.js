'use strict';

var server = require('server');
server.extend(module.superModule);

// real time order export
server.append('Confirm', function (req, res, next) {
    var OrderMgr = require('dw/order/OrderMgr');
    var Site = require('dw/system/Site');

    var orderID = req.form.orderID;
    var orderToken = req.form.orderToken;
    var enableAscendOrderExport = Site.getCurrent().getCustomPreferenceValue('ascend_EnableOrderExport');
    var enableAscendOrderExport_realTime = Site.getCurrent().getCustomPreferenceValue('ascend_EnableOrderExport_Realtime');

    if (orderID && orderToken && enableAscendOrderExport && enableAscendOrderExport_realTime) {
        try {
            var order = OrderMgr.getOrder(orderID, orderToken);
            var serviceHelper = require('~/cartridge/scripts/helpers/ascendServiceHelper');
            var access_token = serviceHelper.getAccessToken();
            if (access_token) {
                serviceHelper.sendOrder(order, access_token);
            }
        } catch (e) {
            var logger = require('dw/system/Logger').getLogger('AscendRMS-sendOrder', 'realtime');
            logger.info("Unable to export order: {0}", order.orderNo);
        }
    }

    next();
});

module.exports = server.exports();