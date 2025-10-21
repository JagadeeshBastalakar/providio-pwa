'use strict';

/**
 * Delete any existing open temporary baskets
 */
function deleteTempBasket() {
    var BasketMgr = require('dw/order/BasketMgr');
    var Transaction = require('dw/system/Transaction');

    Transaction.wrap(function () {
        BasketMgr.getTemporaryBaskets().toArray().forEach(function (basket) {
            BasketMgr.deleteTemporaryBasket(basket);
        });
    });
}

/**
 * Creates a temporary basket to use for Buy Now.
 * @returns {dw.order.Basket} basket to use for Buy Now
 */
function createBuyNowBasket() {
    var BasketMgr = require('dw/order/BasketMgr');
    // Delete any existing open temporary baskets
    deleteTempBasket();
    // Create a new temporary basket
    return BasketMgr.createTemporaryBasket();
}

/**
 * @param {*} pid - the productId of the product being added to the cart
 * @param {*} quantity - the number of products to the cart
 * @param {*} defaultAddress - default address of the customer in my account section
 * @returns {boolean} returns a boolean value to decide the flow of checkout
 * Preparing temprory basket for BuyNow
 */
function buyNowPrepareTempBasket(pid, quantity, defaultAddress) {
    var Transaction = require('dw/system/Transaction');
    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var proceedToCheckout = false;

    Transaction.wrap(function () {
       var tempBasket = createBuyNowBasket();
       var shipment = tempBasket.defaultShipment;

        // Clear any existing line items out of the basket
       tempBasket.productLineItems.toArray().forEach(function (pli) {
            tempBasket.removeProductLineItem(pli);
        });

        // Create a product line item for the product, option model, and quantity
        var pli = tempBasket.createProductLineItem(pid, shipment);
        pli.setQuantityValue(quantity || 1);

        if (defaultAddress && !tempBasket.defaultShipment.shippingAddress) {
            var shippingData = {
                address: defaultAddress
            };
            COHelpers.copyShippingAddressToShipment(shippingData, tempBasket.defaultShipment);
            COHelpers.copyBillingAddressToBasket(defaultAddress, tempBasket);
        }

        // Calculate basket
        basketCalculationHelpers.calculateTotals(tempBasket);
    });

    return proceedToCheckout;
}

/**
 * @param {dw.order.Basket} currentBasket - Current users's basket
 * @param {string} pid - the productId of the product being added to the cart
 * @param {number} quantity - the number of products to the cart
 * @param {SelectedOption[]} options - product options
 * @param {{Object}} defaultAddress - default address of the customer in my account section
 * @return {boolean} returns a boolean value to decide the flow of checkout
*/
function buyNowPrepareBasket(currentBasket, pid, quantity, options, defaultAddress) {
    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
    var proceedToCheckout = false;
    
    //Adding product to cart
    buyNowAddTocart(currentBasket, pid, quantity, options);
    // Adding customer default address to current basket
    if (defaultAddress && !currentBasket.defaultShipment.shippingAddress) {
        var shippingData = {
            address: defaultAddress
        };
        COHelpers.copyShippingAddressToShipment(shippingData, currentBasket.defaultShipment);
        COHelpers.copyBillingAddressToBasket(defaultAddress, currentBasket);
    }
    return proceedToCheckout;
}

/**
 * @param {dw.order.Basket} currentBasket - Current users's basket
 * @param {string} pid - the productId of the product being added to the cart
 * @param {number} quantity - the number of products to the cart
 * @param {SelectedOption[]} options - product options
*/
function buyNowAddTocart(currentBasket, pid, quantity, options) {
    var Transaction = require('dw/system/Transaction');
    var cartHelper = require('*/cartridge/scripts/cart/cartHelpers');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var result;

    if (currentBasket) {
        Transaction.wrap(function () {
            if (currentBasket.allProductLineItems.empty && currentBasket.giftCertificateLineItems.empty) {
                // add current product to basket
                result = cartHelper.addProductToCart(currentBasket, pid, quantity, [], options);
            } else {
                // move basket items to product list and clear the basket
                var moveItemsToProductListResult = cartHelper.moveBasketItemsToProductList(currentBasket, customer)
                if (!moveItemsToProductListResult.error) {
                    // now add the buyNow product to cart
                    result = cartHelper.addProductToCart(currentBasket, pid, quantity, [], options);
                } else {
                    return false;
                }
            }
            if (!result.error) {
                cartHelper.ensureAllShipmentsHaveMethods(currentBasket);
                // delete the session data
                delete session.custom.SkipTaxCalculation;
                basketCalculationHelpers.calculateTotals(currentBasket);
            }
        });
    }
}

module.exports = {
    buyNowPrepareBasket: buyNowPrepareBasket,
    buyNowAddTocart: buyNowAddTocart,
    createBuyNowBasket: createBuyNowBasket,
    deleteTempBasket: deleteTempBasket,
    buyNowPrepareTempBasket: buyNowPrepareTempBasket
};
