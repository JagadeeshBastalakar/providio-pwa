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

server.append('RemoveProduct', function (req, res, next) {
    var productListHelper = require('*/cartridge/scripts/productList/productListHelpers');
    var viewData = res.getViewData();
    if (viewData.success) {
        var Resource = require('dw/web/Resource');
        viewData.msg = Resource.msg('wishlist.removefromwishlist.success.msg', 'wishlist', null);
    }
    var list = productListHelper.getList(req.currentCustomer.raw, { type: 10 });
    var wishlistCount = list && list.items && list.items.length ? list.items.length : 0;
    viewData.wishlistCount = wishlistCount.toString();
    res.setViewData(viewData);

    next();
});

server.append('AddProduct', function (req, res, next) {
    var productListHelper = require('*/cartridge/scripts/productList/productListHelpers');
    var viewData = res.getViewData();
    var list = productListHelper.getList(req.currentCustomer.raw, { type: 10 });
    var wishlistCount = list && list.items && list.items.length ? list.items.length : 0;
    viewData.wishlistCount = wishlistCount.toString();
    res.setViewData(viewData);

    next();
});

server.append('RemoveProductAccount', function (req, res, next) {
    var productListHelper = require('*/cartridge/scripts/productList/productListHelpers');
    var viewData = res.getViewData();
    var list = productListHelper.getList(req.currentCustomer.raw, { type: 10 });
    var wishlistCount = list && list.items && list.items.length ? list.items.length : 0;
    viewData.wishlistCount = wishlistCount.toString();
    res.setViewData(viewData);

    next();
});

server.get('WishlistCount', function (req, res, next) {
    var productListHelper = require('*/cartridge/scripts/productList/productListHelpers');
    var list = productListHelper.getList(req.currentCustomer.raw, { type: 10 });
    var wishlistCount = list && list.items && list.items.length ? list.items.length : 0;
    res.render('account/wishlist/wishlistCount', {
        wishlistCount: wishlistCount.toString()
    });

    next();
});

server.get('GetHeartIcon', function (req, res, next) {
    var productHelper = require('*/cartridge/scripts/helpers/productHelpers');
    var showProductPageHelperResult = productHelper.showProductPage(req.querystring, req.pageMetaData);

    res.render('account/wishlist/wishlistIcon', {
        product: showProductPageHelperResult.product
    });
    next();
});

/**
 * Extended this route to set selected optionId , optionVal and to Update in Option model
 */
server.append('EditProductListItem', function (req, res, next) {
    var Transaction = require('dw/system/Transaction');
    var ProductMgr = require('dw/catalog/ProductMgr');
    var collections = require('*/cartridge/scripts/util/collections');
    var productListHelper = require('*/cartridge/scripts/productList/productListHelpers');

    var productList = productListHelper.getList(req.currentCustomer.raw, { type: 10 });
    var pid = req.form.pid;
    var optionId = req.form.optionId || null;
    var optionVal = req.form.optionVal || null;
    collections.forEach(productList.items, function (item) {
        if(item.productID == pid) {
            Transaction.wrap(function () {
                var apiProduct = ProductMgr.getProduct(pid);
                if (apiProduct.optionProduct) {
                    var optionModel = apiProduct.getOptionModel();
                    var option = optionModel.getOption(optionId);
                    var optionValue = optionModel.getOptionValue(option, optionVal);

                    optionModel.setSelectedOptionValue(option, optionValue);
                    item.setProductOptionModel(optionModel);
                }
            });
        }
    });

    return next();
})

module.exports = server.exports();
