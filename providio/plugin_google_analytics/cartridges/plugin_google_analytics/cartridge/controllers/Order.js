'use strict';

var server = require('server');
server.extend(module.superModule);

server.append('Confirm', function (req, res, next) {
    var Site = require('dw/system/Site');
    var isGAEnabled = Site.getCurrent().getCustomPreferenceValue('isGoogleAnalyticsEnabled');
    if (isGAEnabled) {
        var viewData = res.getViewData();
        var order = null;
        if (viewData.order) {
            order = require('dw/order/OrderMgr').getOrder(viewData.order.orderNumber);
            viewData.dwOrder = order;
        }
        var gaHelpers = require('*/cartridge/scripts/ga/helper');
        var gtmLoadEvents = gaHelpers.trackPurchaseDetails(viewData);
        var URLUtils = require('dw/web/URLUtils');
        viewData.isGAEnabled = isGAEnabled;
        viewData.gtmLoadEvents = gtmLoadEvents;
        viewData.JSUrl = URLUtils.staticURL('/js/gtag.js');
        res.setViewData(viewData);
    }
    next();
});

module.exports = server.exports();
