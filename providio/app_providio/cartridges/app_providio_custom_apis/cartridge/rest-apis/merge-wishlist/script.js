'use strict';

exports.mergeWishlist = function () {
    var RESTResponseMgr = require('dw/system/RESTResponseMgr');

    var httpParams = request.getHttpParameterMap();
    var wishlist = httpParams.get('c_wishlist').getStringValue();
    var guestWishlistProducts = JSON.parse(wishlist);

    if (guestWishlistProducts) {
        var Transaction = require('dw/system/Transaction');
        var ProductMgr = require('dw/catalog/ProductMgr');
        var productListHelper = require('*/cartridge/scripts/productList/productListHelpers');

        var list = productListHelper.getCurrentOrNewList(customer, {
            type: 10
        });
        var listItems = list.items.toArray();

        for (var key in guestWishlistProducts) {
            listItems.forEach(function (item) {
                if (item.productID === key) {
                    Transaction.wrap(function () {
                        list.removeItem(item);
                    });
                }
            });

            var apiProduct = ProductMgr.getProduct(key);
            Transaction.wrap(function () {
                var productlistItem = list.createProductItem(apiProduct);

                if (apiProduct && apiProduct.optionProduct) {
                    var optionModel = apiProduct.getOptionModel();
                    var option = optionModel.getOption(null);
                    var optionValue = optionModel.getOptionValue(option, null);

                    optionModel.setSelectedOptionValue(option, optionValue);
                    productlistItem.setProductOptionModel(optionModel);
                }

                if (apiProduct && apiProduct.master) {
                    productlistItem.setPublic(false);
                }

                productlistItem.setQuantityValue(guestWishlistProducts[key]);
            });
        }

        RESTResponseMgr.createSuccess({ success: true }).render();
    } else {
        RESTResponseMgr
            .createError(404, 'wishlist_not_found', 'Wishlist Not Found', 'The requested wishlist could not be found.')
            .render();
    }
};

exports.mergeWishlist.public = true;
