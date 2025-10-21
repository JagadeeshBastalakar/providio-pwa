'use strict';

var server = require('server');
var page = module.superModule;
server.extend(page);

var gpayHelpers = require('*/cartridge/scripts/helpers/gpayHelpers');

var ProductMgr = require('dw/catalog/ProductMgr');

server.append('Begin', function (req, res, next) {
    var viewData = res.getViewData();
    viewData.googlePaymentsConfig = JSON.stringify(gpayHelpers.getGooglePaymentsClient());
    res.setViewData(viewData);

    next();
})

module.exports = server.exports();
