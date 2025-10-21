'use strict';

var server = require('server');
server.extend(module.superModule);

/**
 * This route is extended to handle:
 * get the pagedesigner page
 * Bopis feature
*/
server.prepend('Show', function (req, res, next) {
    var Site = require('dw/system/Site');
    var StoreMgr = require('dw/catalog/StoreMgr');

    var viewData = res.getViewData();

    // Bopis implementation STARTS
    var isPickupInStoreEnabled = Site.getCurrent().getCustomPreferenceValue('enableStorePickUp');
    var storeId = session.custom.storeId;
    if (isPickupInStoreEnabled && storeId) {
        viewData.enableStorePickUp = isPickupInStoreEnabled;
        if (isPickupInStoreEnabled) {
            var pid = req.querystring.pid;
            if (pid && storeId) {
                var store = StoreMgr.getStore(storeId);
                viewData.store = store;
            }
        }
    }
    // Bopis implementation ENDS

    res.setViewData(viewData);
    next();
});

/**
 * This route is extended to handle:
 * get the pagedesigner page
 * GTM feature
*/
server.append('Show', function (req, res, next) {
    var gtmHelpers = require('*/cartridge/scripts/gtm/gtmHelpers');

    var viewData = res.getViewData();
    var customer = req.currentCustomer.raw;
    viewData.customer = customer;

    if (gtmHelpers.isEnabled) {
        var pdData = gtmHelpers.getPdpData(viewData);
        pdData.event = 'view_item';
        viewData.pdData = JSON.stringify(pdData);
    }

    if (gtmHelpers.isGA4Enabled) {
        var ga4PdData = gtmHelpers.getGA4PdpData(viewData);
        ga4PdData.event = 'view_item_GA4';
        viewData.ga4PdData = JSON.stringify(ga4PdData);
    }

    if (viewData.product && viewData.product.isProductInWishlist) {
        viewData.isProductInWishlist = viewData.product.isProductInWishlist;
    }

    res.setViewData(viewData);
    next();
});

/**
* Product-ShowQuickView : This route is extended to handle:
* Bazarvoice reviews
*/
server.append('ShowQuickView', function (req, res, next) {
    var Site = require('dw/system/Site');
    var viewData = res.getViewData();

    if (Site.getCurrent().getCustomPreferenceValue('reviewsProvider') == 'bvReview') {
        var BVHelper = require('*/cartridge/scripts/lib/libBazaarvoice').getBazaarVoiceHelper();
        viewData.bvScout = BVHelper.getBvLoaderUrl();
    }

    res.setViewData(viewData);

    next();
});

/**
 * This route is extended to handle:
 * product Images  feature
 * Einstein for variations
 * Bopis feature
*/
server.append('Variation', function (req, res, next) {
    var renderTemplateHelper = require('*/cartridge/scripts/renderTemplateHelper');
    var URLUtils = require('dw/web/URLUtils');
    var Site = require('dw/system/Site');

    var viewData = res.getViewData();

    // Einstein recommedations for variation products.
    if (Site.getCurrent().getCustomPreferenceValue('enableVariationsForEinstein')) {
        var Bytes = require('dw/util/Bytes');
        var MessageDigest = require('dw/crypto/MessageDigest');
        var einsteinHelper = require('*/cartridge/scripts/helpers/einsteinHelpers');
        var hashedCustomerID = req.currentCustomer.raw.authenticated ? dw.crypto.Encoding.toHex(new MessageDigest('SHA-256').digestBytes(new Bytes(req.currentCustomer.raw.ID))) : '';
        // Send einstein activities
        einsteinHelper.sendActivities(viewData.product, hashedCustomerID);
    }

    if (viewData.product) {
        viewData.pdpImages = renderTemplateHelper.getRenderedHtml({
            product: viewData.product
        }, 'product/components/imageCarousel');
        viewData.pdpWindowUrl = URLUtils.url('Product-Show', 'pid', viewData.product.id).relative().toString();
    }

    // Bopis implementation STARTS
    var isPickupInStoreEnabled = Site.getCurrent().getCustomPreferenceValue('enableStorePickUp');
    var storeId = session.custom.storeId;
    if (isPickupInStoreEnabled && storeId) {
        viewData.storeId = storeId;
    }
    // Bopis implementation ENDS

    res.setViewData(viewData);
    next();
});

module.exports = server.exports();
