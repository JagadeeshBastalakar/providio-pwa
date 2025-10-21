'use strict';

var server = require('server');
server.extend(module.superModule);

server.append('Begin', function (req, res, next) {
    var Site = require('dw/system/Site');
    var isGAEnabled = Site.getCurrent().getCustomPreferenceValue('isGoogleAnalyticsEnabled');
    if (isGAEnabled) {
        var viewData = res.getViewData();
        var gaHelpers = require('*/cartridge/scripts/ga/helper');
        var gtmLoadEvents = gaHelpers.trackCheckoutDetails(viewData, 'Checkout-Begin');
        var URLUtils = require('dw/web/URLUtils');
        res.setViewData({
            isGAEnabled: isGAEnabled,
            gtmLoadEvents: gtmLoadEvents,
            JSUrl: URLUtils.staticURL('/js/gtag.js')
        });
    }
    next();
});

module.exports = server.exports();
