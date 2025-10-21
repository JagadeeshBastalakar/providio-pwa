'use strict';

var server = require('server');
server.extend(module.superModule);

var pageMetaData = require('*/cartridge/scripts/middleware/pageMetaData');

/**
 * Extended this route to get the page title
 */
server.prepend('Show', function (req, res, next) {
    var Site = require('dw/system/Site');
    var pageMetaHelper = require('*/cartridge/scripts/helpers/pageMetaHelper');
    pageMetaHelper.setPageMetaTags(req.pageMetaData, Site.current);

    next();
}, pageMetaData.computedPageMetaData);

server.append('Show', function (req, res, next) {
    var viewData = res.getViewData();
    if (req.querystring.rurl == 2) {
        viewData.limited = true;
        res.setViewData(viewData);
    }
    next();
});

module.exports = server.exports();
