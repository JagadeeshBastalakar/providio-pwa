'use strict';

var server = require('server');

/**
 * Lookup-Show : Product search dashboard
 * @name app_providio/Lookup-Show
 * @param {querystringparameter} - pid - supplied productId in the search bar.
 * @param {querystringparameter} - fetchVariations - A decision on whether to retrieve the variations or not.
 * @param {serverfunction} - get
 */
server.get('Show', function (req, res, next) {
    var URLUtils = require('dw/web/URLUtils');
    var system = require('dw/system/System');
    // If the instance is production, it will reroute to the home page.
    if (system.getInstanceType() !== 2) {
        var pid = req.querystring.dataStored ? req.querystring.dataStored : '';
        var fetchVariations = req.querystring.fetchVariations ? req.querystring.fetchVariations : '';
        var productArray = [];
        if (pid) {
            var ProductMgr = require('dw/catalog/ProductMgr');
            var productIds = pid.split(',');
            for (var i = 0; i < productIds.length; i++) {
                var productID = productIds[i];
                var product = ProductMgr.getProduct(productID);
                if (product != null) {
                    productArray.push(product);
                }
            }
            res.render('lookupDashboard/data', {
                productIds: productArray,
                fetchVariations: fetchVariations
            });
        } else {
            res.render('lookupDashboard/dashboard');
        }
    } else {
        res.redirect(URLUtils.url('Home-Show'));
    }
    next();
});

module.exports = server.exports();
