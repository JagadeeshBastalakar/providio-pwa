'use strict';

var server = require('server');

var ProductMgr = require('dw/catalog/ProductMgr');
var ProductFactory = require('*/cartridge/scripts/factories/product');
var Logger = require('dw/system/Logger');

//render helpers for velocity template use from hooks
server.get('HtmlHead', server.middleware.include, function (req, res, next) {
    var powerReviewsHelpers = require('*/cartridge/scripts/helpers/powerReviewsHelpers');
    var prPages = powerReviewsHelpers.getPowerReviewsActionEndpoints();

    res.render('reviews/powerReviewsHeaderScripts', {
        action: req.querystring.action,
        prPages: prPages,
        isOrderConfirmationPage: req.querystring.isOrderConfirmationPage
    });

    next();
});

//render helpers for velocity template for PDP from hooks
server.get('PDP', server.middleware.include, function (req, res, next) {
    var apiProduct = '';
    if ('productID' in req.querystring && !empty(req.querystring.productID)) {
        apiProduct = ProductMgr.getProduct(req.querystring.productID);
    }
    // get product object
    var product = {
        pid: req.querystring.productID
    };
    var product = ProductFactory.get(product);
    var powerReviewsHelpers = require('*/cartridge/scripts/helpers/powerReviewsHelpers');

    var context = {
        action: req.querystring.action,
        prEnabled: req.querystring.prEnabled,
        prApiKey: req.querystring.prApiKey,
        prMerchantID: req.querystring.prMerchantID,
        prMerchantGroupID: req.querystring.prMerchantGroupID,
        prLocale: req.querystring.prLocale,
        product: product,
        proudctId: product.productType === 'variant' ? product.masterProductId : product.id,
        manufacturerId: apiProduct && apiProduct.getManufacturerSKU() || '',
        productUPC: apiProduct && apiProduct.getUPC() || '',
        productPrice: product && product.price && product.price.sales && product.price.sales.decimalPrice || product.price && product.price.list && product.price.list.decimalPrice,
        productImage: product && product.images.large && product.images.large.length > 0 ? product.images.large[0].absURL : ''
    };

    if (powerReviewsHelpers.isVariantsDataEnabledinFeedless()) {
        context.variants = powerReviewsHelpers.getVariants(apiProduct);
    }

    res.render('reviews/powerReviewsPDPScript', context);

    next();
});

//render helpers for velocity template for PDP from hooks
server.get('PLP', server.middleware.include, function (req, res, next) {
    res.render('reviews/powerReviewsPLPScript', {
        action: req.querystring.action,
        prEnabled: req.querystring.prEnabled,
        prApiKey: req.querystring.prApiKey,
        prMerchantID: req.querystring.prMerchantID,
        prMerchantGroupID: req.querystring.prMerchantGroupID,
        prLocale: req.querystring.prLocale
    });

    next();
});

// renders write review form from power reviews 
server.get('WriteReview', function (req, res, next) {
    var URLUtils = require('dw/web/URLUtils');
    var product = ProductMgr.getProduct(req.querystring.pr_page_id);

    res.render('reviews/writeReview', {
        product: product,
        pageId: req.querystring.pr_page_id
    });

    next();
});

//render helpers for velocity template for PDP from hooks
server.get('PRBeacon', server.middleware.include, function (req, res, next) {
    var OrderMgr = require('dw/order/OrderMgr');
    var order = req.querystring.orderNo && OrderMgr.getOrder(req.querystring.orderNo) || null;
    var orderItemObject = {};
    var orderItems = [];
    var orderFeed = {};
    var plis = order && order.getAllProductLineItems();
    try {
        for (var i = 0; i < plis.length; i++) {
            var pli = plis[i];
            var variantID = '';
            var productID = pli.product.ID;

            if (pli.product) {
                if (pli.product.variant) {
                    productID = pli.product.masterProduct.ID;
                    variantID = pli.product.ID;
                }
                orderItems.push({
                    page_id: productID,
                    page_id_variant: variantID,
                    product_name: pli.productName,
                    quantity: pli.quantityValue,
                    unit_price: pli.price.value
                });
            }
        }
        var currentCustomer = 'raw' in req.currentCustomer ? req.currentCustomer.raw : req.currentCustomer;
        var profile = currentCustomer.profile;

        orderFeed = {
            merchantGroupId: req.querystring.prMerchantGroupID,
            merchantId: req.querystring.prMerchantID,
            locale: req.querystring.prLocale,
            merchantUserId: profile && profile.customerNo || order && order.getCustomer().getID(),
            marketingOptIn: true,
            userEmail: order && order.getCustomerEmail(),
            userFirstName: profile && profile.firstName || order && order.getBillingAddress().getFirstName(),
            userLastName: profile && profile.lastName || order && order.getBillingAddress().getLastName(),
            orderId: order && order.orderNo,
            orderItems: orderItems || {}
        };
    } catch (error) {
        Logger.error('[PowerReviews.js], Error while generating order feed for PowerReviews., Error - {0}', error);
    }

    res.render('reviews/powerReviewsBeaconScript', {
        action: req.querystring.action,
        prEnabled: req.querystring.prEnabled,
        prApiKey: req.querystring.prApiKey,
        prMerchantGroupID: req.querystring.prMerchantGroupID,
        orderFeed: orderFeed && JSON.stringify(orderFeed)
    });

    next();
});

module.exports = server.exports();
