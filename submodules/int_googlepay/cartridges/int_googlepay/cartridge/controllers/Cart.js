'use strict';

var server = require('server');
var page = module.superModule;
server.extend(page);

var gpayHelpers = require('*/cartridge/scripts/helpers/gpayHelpers');

/**
 * Cart-Show: This end point is extended to get the Google Payments Client information.
 */
server.prepend('Show', function (req, res, next) {
    var viewData = res.getViewData();
    viewData.googlePaymentsConfig = JSON.stringify(gpayHelpers.getGooglePaymentsClient());
    res.setViewData(viewData);

    next();
});

/**
 * Cart-MiniCartShow: This end point is extended to get the Google Payments Client information.
 */
server.prepend('MiniCartShow', function (req, res, next) {
    var viewData = res.getViewData();
    viewData.googlePaymentsConfig = JSON.stringify(gpayHelpers.getGooglePaymentsClient());
    res.setViewData(viewData);

    next();
});

module.exports = server.exports();