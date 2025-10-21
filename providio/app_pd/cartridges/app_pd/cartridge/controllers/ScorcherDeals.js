'use strict';

const server = require('server');
const Scorchers = require('*/cartridge/scripts/Scorchers');

/**
 * ScorcherDeals-GetMeta : The ScorcherDeals-GetMeta endpoint will set the Scorcher Deals duration.
 * @param {serverfunction} - get 
 */
server.get('GetMeta', function (req, res, next) {
    var meta = {};
    meta.serverTime = new Date();
    meta.duration = Scorchers.config.duration;
    res.json({ meta: meta });
    next();
});

/**
 * ScorcherDeals-GetCurrent : The ScorcherDeals-GetCurrent endpoint will set particular time through prefernce for scorcher's component
 * @param {serverfunction} - get
 */
server.get('GetCurrent', function (req, res, next) {
    var scorcher = Scorchers.getCurrent();
    _renderScorcher(req, res, next, scorcher);
});

/**
 * ScorcherDeals-GetNext : The ScorcherDeals-GetNext endpoint will set the products for loop all the products with using assigned intervals
 * @param {serverfunction} - get
 */
server.get('GetNext', function (req, res, next) {
    var scorcher = Scorchers.getNext();

    if (!scorcher) {
        res.setStatusCode(404);
    }

    _renderScorcher(req, res, next, scorcher);
});


/**
 * ScorcherDeals-AddToCart : The ScorcherDeals-AddToCart endpoint is responsible for displaying the cart icon in the header with the number of items in the current basket
 * @name Base/Cart-AddProduct
 * @function
 * @memberof Cart
 * @param {httpparameter} - pid - product ID
 * @param {httpparameter} - quantity - quantity of product
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.post('AddToCart', function (req, res, next) {
    var BasketMgr = require('dw/order/BasketMgr');
    var Resource = require('dw/web/Resource');
    var Transaction = require('dw/system/Transaction');
    var CartModel = require('*/cartridge/models/cart');
    var ProductLineItemsModel = require('*/cartridge/models/productLineItems');
    var cartHelper = require('*/cartridge/scripts/cart/cartHelpers');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');

    var currentBasket = BasketMgr.getCurrentOrNewBasket();
    var productId = req.form.pid;
    var quantity;
    var result;

    if (currentBasket) {
        Transaction.wrap(function () {
            if (!req.form.pidsObj) {
                quantity = req.form.quantity ? parseInt(req.form.quantity, 10) : 1;
                result = cartHelper.addProductToCart(
                    currentBasket,
                    productId,
                    quantity
                );
            }
            var productLineItemsIterator = currentBasket.allProductLineItems.iterator();
            var productLineItem;
            while (productLineItemsIterator.hasNext()) {
                var currentLineItem = productLineItemsIterator.next();
                if (currentLineItem.UUID === result.uuid) {
                    productLineItem = currentLineItem;
                    break;
                }
            }
            productLineItem ? productLineItem.custom.isScorcherDeal = true : '';

            try {
                currentBasket.createCouponLineItem(Scorchers.config.couponID, true);
            }
            catch (e) {
            }

            if (!result.error) {
                cartHelper.ensureAllShipmentsHaveMethods(currentBasket);
                basketCalculationHelpers.calculateTotals(currentBasket);
            }
        });
    }

    var quantityTotal = ProductLineItemsModel.getTotalQuantity(currentBasket.productLineItems);
    var cartModel = new CartModel(currentBasket);

    var reportingURL = cartHelper.getReportingUrlAddToCart(currentBasket, result.error);

    res.json({
        reportingURL: reportingURL,
        quantityTotal: quantityTotal,
        message: result.message,
        cart: cartModel,
        error: result.error,
        pliUUID: result.uuid,
        minicartCountOfItems: Resource.msgf('minicart.count', 'common', null, quantityTotal)
    });

    next();
});

/**
 * _renderScorcher function will renders the scortcher component based on object
 */
function _renderScorcher(req, res, next, scorcher) {
    var URLUtils = require('dw/web/URLUtils');
    var ProductFactory = require('*/cartridge/scripts/factories/product');
    var addToCartUrl = URLUtils.url('ScorcherDeals-AddToCart');

    if (!scorcher) {
        res.render('/scorchers/noscorcher');
        return next();
    }

    var product = ProductFactory.get({ pid: scorcher.pid });
    res.cachePeriod = 0;
    res.render('/scorchers/scorcher', {
        scorcher: scorcher,
        product: product,
        addToCartUrl: addToCartUrl
    });
    next();
}

module.exports = server.exports();
