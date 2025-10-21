'use strict';

const server = require('server');

var Logger = require('dw/system/Logger').getLogger('int_conv_comm', 'Concierge-Cart');

/**
 * Adds products to current basket
 */
server.get('Cart', server.middleware.https, (req, res, next) => {
    const BasketMgr = require('dw/order/BasketMgr');
    const Transaction = require('dw/system/Transaction');
    const cartHelper = require('*/cartridge/scripts/cart/cartHelpers');
    const URLUtils = require('dw/web/URLUtils');
    const ProductFactory = require('*/cartridge/scripts/factories/product');

    const basketData = req.querystring.basket || null;
    const productsToAdd = basketData ? basketData.split(',') : [];

    if (productsToAdd.length > 0) {
        const currentBasket = BasketMgr.getCurrentOrNewBasket();
        if (currentBasket) {
            const productLineItems = currentBasket.productLineItems;
            Transaction.wrap(() => {
                productsToAdd.forEach((productToAdd) => {
                    let product = ProductFactory.get({ pid: productToAdd });
                    if (Object.keys(product).length === 0) {
                        Logger.error('Product not found: ' + productToAdd);
                        return;
                    }
                    const options = product.options && product.options.length > 0 ? product.options[0] : {};
                    const qtyInCart = cartHelper.getQtyAlreadyInCart(product.id, productLineItems);

                    if (qtyInCart === 0 && !['master', 'variationGroup', 'set'].includes(product.productType)) {
                        let addResult = cartHelper.addProductToCart(currentBasket, product.id, 1, [], options);
                        if (addResult.error) {
                            Logger.error(
                                'Error occurred while adding to cart. {0}: {1}',
                                addResult.error,
                                addResult.message
                            );
                        }
                    }
                });
            });
        }
    }
    res.redirect(URLUtils.url('Cart-Show'));
    next();
});

server.get('Details', server.middleware.https, (req, res, next) => {
    var email = '';
    var accountId = '', customerId = '', customerNumber='', stripeCustomerID = '';
    if (customer && customer.profile) {
        email = customer.profile.custom.b2ccrm_contactId || '';
        accountId = customer.profile.custom.b2ccrm_accountId || '';
        customerId = customer.ID;
        customerNumber = customer.profile.customerNo;
        stripeCustomerID = customer.profile.custom.stripeCustomerID || '';
    }
    var BasketMgr = require('dw/order/BasketMgr');
    var currentBasket = BasketMgr.getCurrentBasket();
    res.json({
        success:true,
        email: email,
        accountId: accountId,
        customerId: customerId,
        basketId: currentBasket ? currentBasket.getUUID() : null,
        sessionId: session.sessionID,
        customerNo: customerNumber,
        stripeCustomerID: stripeCustomerID
    });
    return next();
});

module.exports = server.exports();
