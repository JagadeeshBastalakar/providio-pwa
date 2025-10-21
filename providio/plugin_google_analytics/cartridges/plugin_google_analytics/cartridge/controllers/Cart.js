'use strict';

var server = require('server');
server.extend(module.superModule);

server.append('Show', function (req, res, next) {
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
    var isGAEnabled = corePreferences.getPreference('isGoogleAnalyticsEnabled');
    if (isGAEnabled) {
        var viewData = res.getViewData();
        var gaHelpers = require('*/cartridge/scripts/ga/helper');
        var gtmLoadEvents = gaHelpers.trackCartDetails(viewData, 'Cart-Show');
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
