'use strict';

var server = require('server');
server.extend(module.superModule);

/**
 * Extended this route to Add the QuickView URL through ViewData For Pd Pages.
 */
server.append('CommerceAssets_ProductTile', function (req, res, next) {
    var URLUtils = require('dw/web/URLUtils');
    var viewData = res.getViewData();

    if (viewData && viewData.productID && viewData.urls) {
        viewData.urls.quickView = URLUtils.url('Product-ShowQuickView', 'pid', viewData.productID).relative().toString();
    }

    res.setViewData(viewData);
    next();
});

module.exports = server.exports();
