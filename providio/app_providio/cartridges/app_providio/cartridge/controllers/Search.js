'use strict';

var server = require('server');
server.extend(module.superModule);

/**
 * This route is extended to handle:
 * breadCrumbs
*/
server.append('Show', function (req, res, next) {
    var productHelper = require('*/cartridge/scripts/helpers/productHelpers');
    var viewData = res.getViewData();
    if (req.querystring.cgid) {
        var breadcrumbs = [];
        var categoryBreadCrumbs = productHelper.getAllBreadcrumbs(req.querystring.cgid, null, breadcrumbs);
        viewData.breadcrumbs = categoryBreadCrumbs.reverse();
        res.setViewData(viewData);
    }
    next();
});

/**
 * This route is extended to handle:
 * GTM feature
*/
server.append('UpdateGrid', function (req, res, next) {
    var gtmHelpers = require('*/cartridge/scripts/gtm/gtmHelpers');
    var viewData = res.getViewData();

    if (gtmHelpers.isEnabled) {
        var searchImpressionData = gtmHelpers.getSearchImpressionData(viewData);
        searchImpressionData.event = 'searchImpressions';
        viewData.searchImpressionData = JSON.stringify(searchImpressionData);
    }

    if (gtmHelpers.isGA4Enabled) {
        var ga4SearchImpressionData = gtmHelpers.getGA4SearchImpressionData(viewData);
        ga4SearchImpressionData.event = 'view_item_list';
        viewData.ga4SearchImpressionData = JSON.stringify(ga4SearchImpressionData);
    }

    res.setViewData(viewData);
    next();
});

module.exports = server.exports();
