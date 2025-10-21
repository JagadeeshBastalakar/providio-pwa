'use strict';

var server = require('server');

/**
 * Buynow-FromOrderConfirmationEmail : Creates the flow for the Email buy again.
 * @name Providio/Buynow-FromOrderConfirmationEmail
 * @param {middleware} - server.middleware.https
 * @param {querystringparameter} - pid
 */
server.get('FromOrderConfirmationEmail', server.middleware.https, function (req, res, next) {
    var BasketMgr = require('dw/order/BasketMgr');
    var URLUtils = require('dw/web/URLUtils');
    var CartModel = require('*/cartridge/models/cart');
    var buyNowHelpers = require('*/cartridge/scripts/helpers/buyNowHelpers');

    var customer = req.currentCustomer.raw;
    var pid = req.querystring.productIds;
    var quantity = 1;
    var currentBasket = BasketMgr.getCurrentOrNewBasket();
    //Adding the product to cart
    buyNowHelpers.buyNowAddTocart(currentBasket, pid, quantity, []);
    var cartModel = new CartModel(currentBasket);

    res.json ({
        error: false,
        redirectUrl: URLUtils.url('Checkout-Begin').toString()
    });

    return next();
});

/**
 * Buynow-Start : Verify the customer and prepares the flow for the buynow
 * @name Providio/Buynow-Start
 * @param {middleware} - server.middleware.https
 * @param {querystringparameter} - pid
 * @return {Object} - Json
 */
server.post('Start', server.middleware.https, function (req, res, next) {
    var BasketMgr = require('dw/order/BasketMgr');
    var URLUtils = require('dw/web/URLUtils');
    var Site = require('dw/system/Site');
    var ProductFactory = require('*/cartridge/scripts/factories/product');
    var CartModel = require('*/cartridge/models/cart');
    var buyNowHelpers = require('*/cartridge/scripts/helpers/buyNowHelpers');

    var customer = req.currentCustomer.raw;
    var proceedToCheckout = true;
    var pid = req.form.pid;
    var productId = {
        pid: pid
    };

    var product = ProductFactory.get(productId);
    var options = req.form.options ? JSON.parse(req.form.options) : [];
    var quantity = parseInt(req.form.quantity, 10);

    if (!pid) {
        // Missing product PID
        res.json({
            status: 'fail'
        });
        return next();
    }

    // session value for buyNow flow for references
    var currentBasket = BasketMgr.getCurrentOrNewBasket();
    // For the registered users, fetching user details and showning in the pop up to place an order.
    if (customer.authenticated && customer.registered) {
        if (customer.getAddressBook().getPreferredAddress()) {
            var paymentProvider = Site.getCurrent().getCustomPreferenceValue('paymentProvider');
            var defaultAddress = customer.getAddressBook().getPreferredAddress();
            if (paymentProvider == 'braintree' && customer.profile.wallet.paymentInstruments.length > 0) {
                var paymentHelper = require('int_braintree/cartridge/scripts/braintree/helpers/paymentHelper');
                var walletPaymentInstruments = customer.profile.wallet.paymentInstruments;
                var defaultPaymentInstrument = paymentHelper.getDefaultWalletPaymentInstrument(walletPaymentInstruments);
                proceedToCheckout = buyNowHelpers.buyNowPrepareTempBasket(pid, quantity, defaultAddress);
                currentBasket = BasketMgr.getTemporaryBaskets()[0];
            } else if (paymentProvider == 'stripe') {
                const stripeHelper = require('*/cartridge/scripts/stripe/helpers/stripeHelper');
                const wallet = stripeHelper.getStripeWallet(customer);
                var walletPaymentInstruments = wallet.getPaymentInstruments();
                if (walletPaymentInstruments.length > 0) {
                    var defaultPaymentInstrument = stripeHelper.getDefaultOrFirstWalletPaymentInstrument(walletPaymentInstruments);
                    proceedToCheckout = buyNowHelpers.buyNowPrepareTempBasket(pid, quantity, defaultAddress);
                    currentBasket = BasketMgr.getTemporaryBaskets()[0];
                }
            }
        }
    }

    //Guest user flow for Buynow - Adding a product to the cart and redirectig to checkout 
    if (proceedToCheckout) {
        buyNowHelpers.buyNowAddTocart(currentBasket, pid, quantity, options);
        var cartModel = new CartModel(currentBasket);

        res.json({
            status: 'success',
            redirectUrl: URLUtils.url('Checkout-Begin').toString()
        });
    } else {
        var Money = require('dw/value/Money');
        var formatMoney = require('dw/util/StringUtils').formatMoney;
        var total = new Money(currentBasket.totalGrossPrice.value, currentBasket.currencyCode)
        // Sending the saved details to the popup
        res.render('product/components/buyNowModel', {
            customer: customer,
            defaultPaymentInstrument: defaultPaymentInstrument,
            defaultAddress: defaultAddress,
            basket: currentBasket,
            product: product,
            formattedTotal : formatMoney(total)
        });
    }

    return next();
});


/**
 * Buynow-Cancel : Closes the buynow window popup and delete the Temprory basket.
 * @param {returns} - json
 */
server.get('Cancel', function (req, res, next) {
    var buyNowHelpers = require('*/cartridge/scripts/helpers/buyNowHelpers');

    buyNowHelpers.deleteTempBasket();

    res.json({
        success: true
    });
    next();
});

/**
 * Buynow-PlaceOrder : One click place order
 * @name Providio/Buynow-PlaceOrder
 * @param {middleware} - server.middleware.https
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.post('PlaceOrder', server.middleware.https, function (req, res, next) {
    var BasketMgr = require('dw/order/BasketMgr');
    var Transaction = require('dw/system/Transaction');
    var URLUtils = require('dw/web/URLUtils');
    var OrderMgr = require('dw/order/OrderMgr');
    var Resource = require('dw/web/Resource');
    var Site = require('dw/system/Site');
    var hooksHelper = require('*/cartridge/scripts/helpers/hooks');
    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');

    var paymentProvider = Site.getCurrent().getCustomPreferenceValue('paymentProvider');
    var customer = req.currentCustomer.raw;
    var currentBasket = BasketMgr.getTemporaryBaskets().length ? BasketMgr.getTemporaryBaskets()[0] : BasketMgr.getCurrentBasket();
    if (paymentProvider == 'braintree') {
        var PaymentManager = require('dw/order/PaymentMgr');
        var paymentHelper = require('int_braintree/cartridge/scripts/braintree/helpers/paymentHelper');
        var {getCustomerPaymentInstrument} = require('int_braintree/cartridge/scripts/braintree/helpers/customerHelper');
        var walletPaymentInstruments = customer.profile.wallet.paymentInstruments;
        var defaultPaymentInstrument = paymentHelper.getDefaultWalletPaymentInstrument(walletPaymentInstruments);
        var paymentMethodIdValue = defaultPaymentInstrument.paymentMethod;
        var paymentProcessor = PaymentManager.getPaymentMethod(paymentMethodIdValue).getPaymentProcessor();
        var paymentInstrument = null;
        var customerPaymentInstrument = getCustomerPaymentInstrument(defaultPaymentInstrument.UUID);
        Transaction.wrap(function () {
            currentBasket.removeAllPaymentInstruments();
    
            paymentInstrument = currentBasket.createPaymentInstrumentFromWallet(customerPaymentInstrument, paymentHelper.getNonGiftCertificateAmount(currentBasket));
            paymentInstrument.paymentTransaction.setPaymentProcessor(paymentProcessor);
            paymentInstrument.custom.braintreeIs3dSecureRequired = false;
            if (paymentMethodIdValue == "CREDIT_CARD"){
                currentBasket.customerEmail = customer.profile.email;
            } else {
                currentBasket.customerEmail = defaultPaymentInstrument.custom.braintreePaypalAccountEmail;
            }
        });
    }

    // Creating an order
    var order = OrderMgr.createOrder(currentBasket);
    // Handle payment authorization 
    var handlePaymentResult = COHelpers.handlePayments(order, order.orderNo);
    if (handlePaymentResult.error) {
        res.json({
            error: true,
            errorMessage: Resource.msg('error.technical', 'checkout', null)
        });
        return next();
    }

    // check fraud detection
    var fraudDetectionStatus = hooksHelper('app.fraud.detection', 'fraudDetection', currentBasket, require('*/cartridge/scripts/hooks/fraudDetection').fraudDetection);
    if (fraudDetectionStatus.status === 'fail') {
        Transaction.wrap(function () { OrderMgr.failOrder(order, true); });
        return next();
    }

    // Places the order
    var placeOrderResult = COHelpers.placeOrder(order, fraudDetectionStatus);
    if (placeOrderResult.error) {
        Transaction.wrap(function () { OrderMgr.failOrder(order, true); });
        return next();
    }

    if (order.getCustomerEmail()) {
        COHelpers.sendConfirmationEmail(order, req.locale.id);
    }

    res.json({
        error: false,
        orderID: order.orderNo,
        orderToken : order.orderToken,
        continueUrl: URLUtils.url('Order-Confirm').toString()
    });
    
    return next();
});

module.exports = server.exports();