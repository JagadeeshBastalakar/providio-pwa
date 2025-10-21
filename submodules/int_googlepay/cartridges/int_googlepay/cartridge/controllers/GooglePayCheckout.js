'use strict';

var server = require('server');

var BasketMgr = require('dw/order/BasketMgr');
var Transaction = require('dw/system/Transaction');
var Logger = require('dw/system/Logger');

/**
 * GooglePayCheckout-GoogleOrderInfo : The GooglePayCheckout-GoogleOrderInfo endpoint gets the order data from the cart.
 * @name GooglePayCheckout-GoogleOrderInfo
 * @function
 * @memberof GooglePayCheckout
 * @param {category} - sensitive
 * @param {renders} - json
 * @param {serverfunction} - get
 */
server.get('GoogleOrderInfo', function (req, res, next) {
    var gpayHelpers = require('*/cartridge/scripts/helpers/gpayHelpers');
    var GooglePayModel = require('*/cartridge/models/googlepay');
    var currentBasket = BasketMgr.getCurrentBasket();
    var defaultShippingMethodID = currentBasket.defaultShipment.shippingMethodID;
    var shippingData = gpayHelpers.getShippingModels(currentBasket);
    var shippingOptionsAndCost = gpayHelpers.getShippingOptionsAndCost(shippingData[0], currentBasket, defaultShippingMethodID);
    var orderData = {};
    orderData.googlePaymentDataRequest = GooglePayModel.getGooglePaymentDataRequest(currentBasket);
    orderData.shipmentsData = shippingOptionsAndCost;

    res.json(orderData);
    next();
});

/**
 * GooglePayCheckout-GooglepayPaymentRequest : The GooglePayCheckout-GooglepayPaymentRequest endpoint makes a service call by sending request and receiving response.
 * @name GooglePayCheckout-GooglepayPaymentRequest
 * @function
 * @memberof GooglepayPaymentRequest
 * @param {querystringparameter} - paymentMethodData - The Payment Method Information (ex: Token).
 * @param {category} - sensitive
 * @param {renders} - json
 * @param {serverfunction} - get
 */
server.get('GooglepayPaymentRequest', function (req, res, next) {
    var Site = require('dw/system/Site');
    var googlepayPayment = require('*/cartridge/scripts/service/googlepayPayment');
    var currentBasket = BasketMgr.getCurrentBasket();
    var merchantAccount = Site.getCurrent().getCustomPreferenceValue('Adyen_merchantCode');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var resData;

    Transaction.wrap(function () {
        basketCalculationHelpers.calculateTotals(currentBasket);
    });

    try {
        var orderNumber = dw.order.OrderMgr.createOrderNo();
        var reqData = googlepayPayment.googlepayRequestData(orderNumber, currentBasket, req.querystring, merchantAccount);
        resData = googlepayPayment.googlepayPaymentRequest(reqData);
    } catch (e) {
        Logger.error('error in googlepay - {0}. error-stack-{1}', e.message, e.stack);
    }

    res.json({
        success: true,
        authResponse: resData.object.text
    });
    next();
});

/**
 * GooglePayCheckout-GooglepayPaymentResponse : The GooglePayCheckout-GooglepayPaymentResponse endpoint gets the Google-Pay Payment Response.
 * @name GooglePayCheckout-GooglepayPaymentResponse
 * @function
 * @memberof GooglepayPaymentResponse
 * @param {querystringparameter} - Response Data - Response after clicking pay button on Google-pay Payment sheet.
 * @param {category} - sensitive
 * @param {renders} - json
 * @param {serverfunction} - get
 */
server.get('GooglepayPaymentResponse', function (req, res, next) {
    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
    var PaymentMgr = require('dw/order/PaymentMgr');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var HookMgr = require('dw/system/HookMgr');
    var GooglePayModel = require('*/cartridge/models/googlepay');
    var collections = require('*/cartridge/scripts/util/collections');

    var currentBasket = BasketMgr.getCurrentBasket();
    var gpayPaymentResponse = req.querystring;
    var authresponseInfo = req.querystring['responseData[authResponse]'];
    try {
        if (gpayPaymentResponse['responseData[success]']) {
            var preferredAddress = GooglePayModel.getpreferredAddress(gpayPaymentResponse);

            collections.forEach(currentBasket.shipments, function (shipment) {
                COHelpers.copyCustomerAddressToShipment(preferredAddress, shipment);
                COHelpers.copyCustomerAddressToBilling(preferredAddress);
            });
            // Set Email for Gpay User

            Transaction.wrap(function () {
                currentBasket.customerEmail = gpayPaymentResponse['paymentData[email]'];
            });


            var paymentMethodID = "GooglePay";
            var processor = PaymentMgr.getPaymentMethod(paymentMethodID).getPaymentProcessor();
            // check to make sure there is a payment processor
            if (!processor) {
                throw new Error(Resource.msg(
                    'error.payment.processor.missing',
                    'checkout',
                    null
                ));
            }
            var result = {};
            if (HookMgr.hasHook('app.payment.processor.' + processor.ID.toLowerCase())) {
                result = HookMgr.callHook('app.payment.processor.' + processor.ID.toLowerCase(),
                    'Handle',
                    currentBasket, {},
                    paymentMethodID,
                    req
                );
            }


            var cardType = gpayPaymentResponse['paymentData[paymentMethodData][info][cardNetwork]'];
            cardType = convertStringintoCamelCase(cardType.toLowerCase());

            var paymentToken = gpayPaymentResponse['paymentData[paymentMethodData][tokenizationData][token]'];
            var paymentInstruments = currentBasket.paymentInstruments;
            for (var i = 0; i < paymentInstruments.length; i++) {
                var paymentInstrument = paymentInstruments[i];
                if (paymentInstrument.getPaymentMethod() == 'CREDIT_CARD') {
                    Transaction.wrap(function () {
                        paymentInstrument.setCreditCardType(cardType);
                        paymentInstrument.setCreditCardToken(paymentToken);
                    });
                }
            }

            // Calculate the basket
            Transaction.wrap(function () {
                basketCalculationHelpers.calculateTotals(currentBasket);
            });
        }
    } catch (e) {
        Logger.error('error in GooglepayPaymentResponse - {0}. error-stack-{1}', e.message, e.stack);
    }
    res.json({
        success: true,
        authResponse: authresponseInfo
    });
    next();
});

//Converting the card type value as camelcase.
function convertStringintoCamelCase(cardType) {
    const arr = cardType.split(" ");
    for (var i = 0; i < arr.length; i++) {
        arr[i] = arr[i].charAt(0).toUpperCase() + arr[i].slice(1);
    }
    const str2 = arr.join(" ");
    return (str2);
}

/**
 * GooglePayCheckout-PlaceOrder : The GooglePayCheckout-PlaceOrder endpoint places the order.
 * @name GooglePayCheckout-PlaceOrder
 * @function
 * @memberof GooglePayCheckout
 * @param {category} - sensitive
 * @param {renders} - json
 * @param {serverfunction} - get
 */
server.post('PlaceOrder', server.middleware.https, function (req, res, next) {
    var OrderMgr = require('dw/order/OrderMgr');
    var Resource = require('dw/web/Resource');
    var URLUtils = require('dw/web/URLUtils');
    var gpayHelpers = require('*/cartridge/scripts/helpers/gpayHelpers');
    var hooksHelper = require('*/cartridge/scripts/helpers/hooks');
    var validationHelpers = require('*/cartridge/scripts/helpers/basketValidationHelpers');
    var addressHelpers = require('*/cartridge/scripts/helpers/addressHelpers');
    var HookMgr = require('dw/system/HookMgr');
    var PaymentMgr = require('dw/order/PaymentMgr');
    var GooglePayModel = require('*/cartridge/models/googlepay');
    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var collections = require('*/cartridge/scripts/util/collections');

    var currentBasket = BasketMgr.getCurrentBasket();
    var gpayPaymentResponse = req.form;
    var flag = req.form.isGpayBtnClickedFromPDPORQuickView;

    if (!currentBasket) {
        res.json({
            error: true,
            cartError: true,
            fieldErrors: [],
            serverErrors: [],
            redirectUrl: URLUtils.url('Cart-Show').toString()
        });
        return next();
    }

    var validatedProducts = validationHelpers.validateProducts(currentBasket);
    if (validatedProducts.error) {
        res.json({
            error: true,
            cartError: true,
            fieldErrors: [],
            serverErrors: [],
            redirectUrl: URLUtils.url('Cart-Show').toString()
        });
        return next();
    }

    var preferredAddress = GooglePayModel.getpreferredAddress(gpayPaymentResponse);

    collections.forEach(currentBasket.shipments, function (shipment) {
        COHelpers.copyCustomerAddressToShipment(preferredAddress, shipment);
        COHelpers.copyCustomerAddressToBilling(preferredAddress);
    });

    // Set Email for Gpay User
    Transaction.wrap(function () {
        currentBasket.customerEmail = gpayPaymentResponse['paymentData[email]'];
    });

    if (req.session.privacyCache.get('fraudDetectionStatus')) {
        res.json({
            error: true,
            cartError: true,
            redirectUrl: URLUtils.url('Error-ErrorCode', 'err', '01').toString(),
            errorMessage: Resource.msg('error.technical', 'checkout', null)
        });

        return next();
    }

    var validationOrderStatus = hooksHelper('app.validate.order', 'validateOrder', currentBasket, require('*/cartridge/scripts/hooks/validateOrder').validateOrder);
    if (validationOrderStatus.error) {
        res.json({
            error: true,
            errorMessage: validationOrderStatus.message
        });
        return next();
    }

    // Check to make sure there is a shipping address
    if (currentBasket.defaultShipment.shippingAddress === null) {
        res.json({
            error: true,
            errorStage: {
                stage: 'shipping',
                step: 'address'
            },
            errorMessage: Resource.msg('error.no.shipping.address', 'checkout', null)
        });
        return next();
    }

    // Check to make sure billing address exists
    if (!currentBasket.billingAddress) {
        res.json({
            error: true,
            errorStage: {
                stage: 'payment',
                step: 'billingAddress'
            },
            errorMessage: Resource.msg('error.no.billing.address', 'checkout', null)
        });
        return next();
    }

    // Calculate the basket
    Transaction.wrap(function () {
        basketCalculationHelpers.calculateTotals(currentBasket);
    });

    var result = {};

    var paymentMethodID = "GooglePay";
    var processor = PaymentMgr.getPaymentMethod(paymentMethodID).getPaymentProcessor();

    if (!processor) {
        throw new Error(Resource.msg(
            'error.payment.processor.missing',
            'checkout',
            null
        ));
    }

    if (HookMgr.hasHook('app.payment.processor.' + processor.ID.toLowerCase())) {
        result = HookMgr.callHook('app.payment.processor.' + processor.ID.toLowerCase(),
            'Handle',
            currentBasket, {},
            paymentMethodID
        );
    }

    // Re-validates existing payment instruments
    var validPayment = COHelpers.validatePayment(req, currentBasket);
    if (validPayment.error) {
        res.json({
            error: true,
            errorStage: {
                stage: 'payment',
                step: 'paymentInstrument'
            },
            errorMessage: Resource.msg('error.payment.not.valid', 'checkout', null)
        });
        return next();
    }

    // Re-calculate the payments.
    var calculatedPaymentTransactionTotal = COHelpers.calculatePaymentTransaction(currentBasket);
    if (calculatedPaymentTransactionTotal.error) {
        res.json({
            error: true,
            errorMessage: Resource.msg('error.technical', 'checkout', null)
        });
        return next();
    }

    // Creates a new order.
    var order = COHelpers.createOrder(currentBasket);
    if (!order) {
        var errorMessage = Resource.msg('error.technical', 'checkout', null);
        res.json({
            error: true,
            errorMessage: errorMessage
        });
        return next();
    }

    var cardType = gpayPaymentResponse['paymentData[paymentMethodData][info][cardNetwork]']; // check this
    cardType = convertStringintoCamelCase(cardType.toLowerCase());

    var authResponse;
    var isOrderFailed;
    if (HookMgr.hasHook('app.payment.' + processor.ID.toLowerCase()) && order) {
        authResponse = HookMgr.callHook(
            'app.payment.' + processor.ID.toLowerCase(),
            'PaymentAuthorize',
            req.form,
            order);
    }

    // var authResponse = JSON.parse(req.form['_data[authResponse]']);
    if (authResponse && authResponse.object && (authResponse.object.resultCode.toLowerCase() == 'authorised' || authResponse.object.resultCode.toLowerCase() == 'received')) {
        isOrderFailed = false;
        Transaction.wrap(function () {
            order.addNote('service response = ', JSON.stringify(authResponse.object));
        })
    } else {
        isOrderFailed = true;
        Transaction.wrap(function () {
            OrderMgr.failOrder(order, true);
            if (authResponse && authResponse.status == 'OK') {
                order.addNote('service response = ', JSON.stringify(authResponse.object));
            } else {
                Logger.error('service error with order number:' + order.orderNo);
                order.addNote('error in service call', '')
            }
        });
    }

    // Handles payment authorization
    var handlePaymentResult = COHelpers.handlePayments(order, order.orderNo);

    // Handle custom processing post authorization
    var options = {
        req: req,
        res: res
    };
    var postAuthCustomizations = hooksHelper('app.post.auth', 'postAuthorization', handlePaymentResult, order, options, require('*/cartridge/scripts/hooks/postAuthorizationHandling').postAuthorization);
    if (postAuthCustomizations && Object.prototype.hasOwnProperty.call(postAuthCustomizations, 'error')) {
        res.json(postAuthCustomizations);
        return next();
    }

    if (handlePaymentResult.error) {
        res.json({
            error: true,
            errorMessage: Resource.msg('error.technical', 'checkout', null)
        });
        return next();
    }

    var fraudDetectionStatus = hooksHelper('app.fraud.detection', 'fraudDetection', currentBasket, require('*/cartridge/scripts/hooks/fraudDetection').fraudDetection);
    if (fraudDetectionStatus.status === 'fail') {
        Transaction.wrap(function () {
            OrderMgr.failOrder(order, true);
        });

        // fraud detection failed
        req.session.privacyCache.set('fraudDetectionStatus', true);

        res.json({
            error: true,
            cartError: true,
            redirectUrl: URLUtils.url('Error-ErrorCode', 'err', fraudDetectionStatus.errorCode).toString(),
            errorMessage: Resource.msg('error.technical', 'checkout', null)
        });

        return next();
    }

    // Places the order
    var placeOrderResult = COHelpers.placeOrder(order, fraudDetectionStatus);
    if (placeOrderResult.error) {
        res.json({
            error: true,
            errorMessage: Resource.msg('error.technical', 'checkout', null)
        });
        return next();
    }

    var paymentToken = gpayPaymentResponse['paymentData[paymentMethodData][tokenizationData][token]'];
    var paymentInstruments = order.paymentInstruments;
    for (var i = 0; i < paymentInstruments.length; i++) {
        var paymentInstrument = paymentInstruments[i];
        if (paymentInstrument.getPaymentMethod() == Resource.msg('label.payment.googlepay', 'confirmation', null)) {
            Transaction.wrap(function () {
                paymentInstrument.setCreditCardType(cardType);
                paymentInstrument.setCreditCardToken(paymentToken);
            });
        }
    }

    if (req.currentCustomer.addressBook) {
        // save all used shipping addresses to address book of the logged in customer
        var allAddresses = addressHelpers.gatherShippingAddresses(order);
        allAddresses.forEach(function (address) {
            if (!addressHelpers.checkIfAddressStored(address, req.currentCustomer.addressBook.addresses)) {
                addressHelpers.saveAddress(address, req.currentCustomer, addressHelpers.generateAddressName(address));
            }
        });
    }

    var paymentInstrument = order.paymentInstrument;
    try {
        Transaction.wrap(function () {
            var paymentProcessor = PaymentMgr.getPaymentMethod(paymentInstrument.getPaymentMethod()).getPaymentProcessor();
            var paymentTransaction = paymentInstrument.paymentTransaction;
            paymentTransaction.paymentProcessor = paymentProcessor;
            paymentInstrument.custom.adyenPaymentData = '';
            if (authResponse && authResponse.status == 'OK' && authResponse.object) {
                paymentTransaction.transactionID = authResponse.object.pspReference;
                order.custom.Adyen_pspReference = authResponse.object.pspReference;
                order.custom.Adyen_eventCode = authResponse.object.resultCode;
                order.custom.Adyen_paymentMethod = authResponse.object.additionalData.paymentMethod;
                order.custom.Adyen_value = authResponse.object.amount && authResponse.object.amount.value;
            }
        });
    } catch (e) {
        Logger.error('error occured while saving auth response in payment instrument.', e.message);
    }

    if (isOrderFailed) {
        var Order = require('dw/order/Order');
        Transaction.wrap(function () {
            order.setPaymentStatus(Order.PAYMENT_STATUS_NOTPAID);
            order.setExportStatus(Order.EXPORT_STATUS_NOTEXPORTED);
            order.setConfirmationStatus(Order.CONFIRMATION_STATUS_NOTCONFIRMED);
        });

        if (flag && flag == 'true') {
            var currentBasket = BasketMgr.getCurrentBasket();
            if (currentBasket) {
                var productLineItems = currentBasket.getAllProductLineItems();
                if (productLineItems.length > 0) {
                    try {
                        Transaction.wrap(function () {
                            for (var i = 0; i < productLineItems.length; i++) {
                                currentBasket.removeProductLineItem(productLineItems[i]);
                            }
                            currentBasket.getDefaultShipment().setShippingMethod(null);
                            basketCalculationHelpers.calculateTotals(currentBasket);
                        });
                    } catch (e) {
                        Logger.error('Unable to remove the Selected product from the cart ' + e.message);
                    }
                }
            }
        }

        gpayHelpers.retainOldBasket(req);

        res.json({
            error: true,
            errorMessage: 'Card is not Authorised or not Received.'
        });
        return next();
    }

    gpayHelpers.retainOldBasket(req);

    if (order.getCustomerEmail()) {
        COHelpers.sendConfirmationEmail(order, req.locale.id);
    }

    // Reset usingMultiShip after successful Order placement
    req.session.privacyCache.set('usingMultiShipping', false);

    res.json({
        error: false,
        orderID: order.orderNo,
        orderToken: order.orderToken,
        continueUrl: URLUtils.url('Order-ConfirmGoogleOrder').toString()
    });

    return next();
});

module.exports = server.exports();