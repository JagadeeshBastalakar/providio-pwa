/* eslint-disable new-cap */

'use strict';

var server = require('server');
server.extend(module.superModule);

var recaptchaProtection = require('*/cartridge/scripts/recaptcha/middleware/recaptcha');

/**
 * StripePayments-ProcessPRPayment : it will fetch shipping, billing and payment details from payment sheet and updates the basket
 * @function
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.post('ProcessPRPayment', server.middleware.https, function (req, res, next) {
    const BasketMgr = require('dw/order/BasketMgr');
    const URLUtils = require('dw/web/URLUtils');
    const Transaction = require('dw/system/Transaction');
    const Resource = require('dw/web/Resource');
    const stripeHelper = require('*/cartridge/scripts/stripe/helpers/stripeHelper');
    const basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');

    var currentBasket = BasketMgr.getCurrentBasket();
    var stripePaymentData = JSON.parse(request.httpParameterMap.get('stripePaymentData').value);
    var option = req.form.option;
    var requestURL = request.httpReferer;

     // Bopis implementation STARTS
     var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
     var isPickupInStoreEnabled = corePreferences.getPreference('enableStorePickUp');
     if (isPickupInStoreEnabled && session.custom.storeId && currentBasket) {
         try {
             var shippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
             var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');
             var pickupShipment = currentBasket.getShipment('pickupInStore');
             var currentCurrency = session.currency.currencyCode;
             var storePickupID = storeHelpers.getStorePickupMethodID(currentCurrency);
             if (pickupShipment) {
                 Transaction.wrap(function () {
                     shippingHelper.selectShippingMethod(pickupShipment, storePickupID);
                     pickupShipment.custom.fromStoreId = session.custom.storeId;
                     pickupShipment.custom.shipmentType = 'instore';
                 });
                 storeHelpers.saveStoreAddressInShipment(pickupShipment);
             }
         } catch (error) {
             let Logger = require('dw/system/Logger');
             Logger.error("Exception thrown at StripePayments.js at Error- {0}. Stack-{1}", error.message, error.stack);
         }
     }
     // Bopis implementation ENDS

    //Remove payment instruments other than Gift Certificate
    var paymentInstruments = currentBasket.getPaymentInstruments();
    var iterator = paymentInstruments.iterator();
    var paymentInstrument = null;
    Transaction.wrap(function () {
        while (iterator.hasNext()) {
            paymentInstrument = iterator.next();
            if (paymentInstrument.paymentMethod === 'GIFT_CERTIFICATE') {
                /* eslint-disable no-continue */
                continue;
            }
            currentBasket.removePaymentInstrument(paymentInstrument);
        }
    });

    // validate billing address
    var missingFields = stripeHelper.validateBillingAddress(stripePaymentData);
    if (missingFields) {
        var queryString = Resource.msg('avatax.error.querstring1', 'checkout', null);
        missingFields = missingFields + ' ' + Resource.msg('fields.missing','checkout',null);
        var redirectURL = stripeHelper.getRedirectURL(requestURL, queryString, missingFields);
        res.json({
            redirectUrl: redirectURL
        });
        return next();
    }

    try {
        Transaction.begin();

        // update email address
        currentBasket.setCustomerEmail(stripePaymentData.payerEmail);

        // Update Stripe Payment State Code
        var validateStripePaymentData = stripeHelper.updateStripeStateCode(stripePaymentData);

        // update shipping address
        stripeHelper.updateShippingAddress(currentBasket, stripePaymentData);

        // validate shipping address for stripe
        var validatedStripeAddress = stripeHelper.validateStripeShippingAddress(currentBasket);
        if (validatedStripeAddress.length > 0 && validatedStripeAddress[0].error) {
            var queryString = Resource.msg('avatax.error.querstring1', 'checkout', null);
            var aavataxError = Resource.msg('avatax.error', 'checkout', null) + ' ' + validatedStripeAddress[0].errorMessgae;
            var redirectURL = stripeHelper.getRedirectURL(requestURL, queryString, aavataxError);
            res.json({
                error: true,
                redirectUrl: redirectURL,
                invalidShippingAddress: true
            });
            return next();
        }

        // update billing data
        stripeHelper.updateBillingAddress(currentBasket, stripePaymentData);

        // recalculate totals
        basketCalculationHelpers.calculateTotals(currentBasket);

        // update card data
        stripeHelper.updateCardData(currentBasket, stripePaymentData);

         // updaing the basket level custom attributes
        currentBasket.custom.stripePaymentType= stripePaymentData.walletName;

        Transaction.commit();

        res.json({
            redirectUrl: URLUtils.url('Checkout-Begin', 'stage', 'placeOrder').toString(),
            error: false
        });
    } catch (e) {
        const Logger = require('dw/system/Logger').getLogger('stripe', 'stripe');
        Logger.error('ProcessPRPayment: exception occured = ' + e.message);
        res.json({
            error: true
        });
    }

    return next();
});

/**
 * StripePayments-LoadShippingMethods : it loads the shipping methods to the payment sheet
 * @function
 * @param {middleware} - server.middleware.https
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.post('LoadShippingMethods', server.middleware.https, function (req, res, next) {
    const BasketMgr = require('dw/order/BasketMgr');
    const stripeCheckoutHelper = require('*/cartridge/scripts/stripe/helpers/checkoutHelper');
    try {
        var stripeOrder = stripeCheckoutHelper.getStripeOrderDetails(BasketMgr.getCurrentBasket());
        var shippingOptions = stripeCheckoutHelper.getShippingOptions();
        res.json({
            orderTotal: stripeOrder.amount,
            shippingOptions: shippingOptions,
            error: false
        });
    } catch (e) {
        const Logger = require('dw/system/Logger').getLogger('stripe', 'stripe');
        Logger.error('LoadShippingMethods: exception occured = ' + e.message);
        res.json({
            error: true
        });
    }

    return next();
});

/**
 * StripePayments-UpdateShippingMethod : it will update shipping method to basket based on selection from payment sheet
 * @function
 * @param {middleware} - server.middleware.https
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.post('UpdateShippingMethod', server.middleware.https, function (req, res, next) {
    const ShippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
    const BasketMgr = require('dw/order/BasketMgr');
    const Transaction = require('dw/system/Transaction');
    const stripeHelper = require('*/cartridge/scripts/stripe/helpers/stripeHelper');
    const stripeCheckoutHelper = require('*/cartridge/scripts/stripe/helpers/checkoutHelper');
    const basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');

    var currentBasket = BasketMgr.getCurrentBasket();
    var shipment = currentBasket.defaultShipment;
    var shippingMethodID = req.form.methodID;

    try {
        // Calculate payment transaction and basket total based on selected shipping method from payment sheet
        Transaction.wrap(function () {
            stripeHelper.setShippingMethod(shipment, shippingMethodID);
            basketCalculationHelpers.calculateTotals(currentBasket);
        });

        // fetch order Total
        var stripeOrder = stripeCheckoutHelper.getStripeOrderDetails(currentBasket);

        res.json({
            orderTotal: stripeOrder.amount,
            error: false
        });
    } catch (e) {
        const Logger = require('dw/system/Logger').getLogger('stripe', 'stripe');
        Logger.error('UpdateShippingMethod: exception occured = ' + e.message);
        res.json({
            error: true
        });
    }

    return next();
});

/**
 * StripePayments-ClearBasket : it will remove the current products from basket and adds a new product to a basket
 * @function
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */

server.post('ClearBasket', function (req, res, next) {
    const ProductMgr = require('dw/catalog/ProductMgr');
    const Transaction = require('dw/system/Transaction');
    const BasketMgr = require('dw/order/BasketMgr');
    const Resource = require('dw/web/Resource');
    const cartHelper = require('*/cartridge/scripts/cart/cartHelpers');
    const stripeHelper = require('*/cartridge/scripts/stripe/helpers/stripeHelper');
    var giftCertHelper = require('*/cartridge/scripts/helpers/giftCertHelpers');

    var currentBasket = BasketMgr.getCurrentBasket();
    if (!currentBasket) {
        res.json({
            success: true
        });
        return next();
    }
    try {
        Transaction.wrap(function () {
            //clear shipping & billing forms
            session.forms.shipping.shippingAddress.addressFields.clearFormElement();
            session.forms.billing.addressFields.clearFormElement();

            //remove shipping address
            var shippingAddress = currentBasket.getDefaultShipment().getShippingAddress();
            stripeHelper.removeAddress(shippingAddress);

            //remove billing address
            var billingAddress = currentBasket.getBillingAddress();
            stripeHelper.removeAddress(shippingAddress);

            //remove existing payment instruments
            currentBasket.removeAllPaymentInstruments();

            //remove selected existing shipping method
            currentBasket.getDefaultShipment().setShippingMethod(null);

            // remove products
            var productLineItems = currentBasket.getAllProductLineItems();
            for (var i = 0; i < productLineItems.length; i++) {
                currentBasket.removeProductLineItem(productLineItems[i]);
            }

            // Removing gift certificate from the cart.
            var giftCertificateLineItems = currentBasket.getGiftCertificateLineItems();
            if (giftCertificateLineItems.length > 0) {
                giftCertHelper.removeGiftLineItemsFromBasket(giftCertificateLineItems,currentBasket);
            }

        });
    } catch (e) {
        res.json({
            error : Resource.msg('error.cannot.remove.product', 'cart', null)
        });
    }

    res.json({
        success: true
    });

    return next();
});

/**
 * StripePayments-LoadPRBElements : it will prepare the required components to render PRB on storefront page
 * @function
 * @param {returns} - json
 * @param {serverfunction} - post
 */

server.get('LoadPRBElements', function (req, res, next) {
    const PaymentMgr = require('dw/order/PaymentMgr');
    const BasketMgr = require('dw/order/BasketMgr');
    const URLUtils = require('dw/web/URLUtils');
    const stripeHelper = require('*/cartridge/scripts/stripe/helpers/stripeHelper');
    const stripeCheckoutHelper = require('*/cartridge/scripts/stripe/helpers/checkoutHelper');

    var stripePRBObject = {};
    var currentBasket = BasketMgr.getCurrentBasket();
    if (currentBasket) {
        var stripeOrder = stripeCheckoutHelper.getStripeOrderDetails(currentBasket);
        stripePRBObject.amount = stripeOrder.amount;
        stripePRBObject.currency = stripeOrder.currency;
        stripePRBObject.shippingOptions = stripeCheckoutHelper.getShippingOptions();
    } else {
        stripePRBObject.amount = 0;
        stripePRBObject.currency = session.currency.currencyCode.toLowerCase();
        stripePRBObject.shippingOptions = [];
    }
    stripePRBObject.action = req.querystring.action;
    stripePRBObject.stripeEnabled = stripeHelper.isStripeEnabled();
    stripePRBObject.prbEnabled = PaymentMgr.getPaymentMethod('STRIPE_PAYMENT_REQUEST_BTN').active;
    stripePRBObject.country = stripeCheckoutHelper.getPRCountry();
    stripePRBObject.actions = {
        processPayment: URLUtils.https('StripePayments-ProcessPRPayment').toString(),
        loadShippingMethods: URLUtils.https('StripePayments-LoadShippingMethods').toString(),
        updateShippingMethod: URLUtils.https('StripePayments-UpdateShippingMethod').toString(),
        clearBasket: URLUtils.https('StripePayments-ClearBasket').toString(),
        supportedCountries : stripeHelper.getSupportedCountries()
    }

    res.render('/stripe/loadPRBElements', {
        stripePRBObject: stripePRBObject
    });

    return next();
});

/**
 * StripePayments-SaveWalletType : it will save respective wallet name in basket
 * @function
 * @param {returns} - json
 * @param {serverfunction} - post
 */

 server.post('SaveWalletType', function (req, res, next) {
    const Transaction = require('dw/system/Transaction');
    var currentBasket = BasketMgr.getCurrentBasket();
    var stripeWalletName = request.httpParameterMap.get('walletName').value; // googlePay or applePay
    try {
        // save walletType in basket for future reference
        Transaction.wrap(function () {
            if (stripeWalletName) {
                currentBasket.custom.stripePaymentType = stripeWalletName;
            }
        });
        res.json({
            error: false
        });
    } catch(e) {
        const Logger = require('dw/system/Logger').getLogger('stripe', 'stripe');
        Logger.error('SaveWalletType: exception occured = ' + e.message);
        res.json({
            error: true
        });
    }

    return next();
});

/**
 * This route is extended to handle:
 * stripe feature
 * gift certificate feature
 * google services : recaptcha feature
 */
server.prepend(
    'CardPaymentSubmitOrder',
    server.middleware.https,
    recaptchaProtection,
    function (req, res, next) {
        var BasketMgr = require('dw/order/BasketMgr');
        var URLUtils = require('dw/web/URLUtils');
        var Transaction = require('dw/system/Transaction');
        var collections = require('*/cartridge/scripts/util/collections');
        var validationHelpers = require('*/cartridge/scripts/helpers/basketValidationHelpers');
        var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
        var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
        // Assigning temprory basket in current basket for buynow flow
        var currentBasket = BasketMgr.getTemporaryBaskets().length ? BasketMgr.getTemporaryBaskets()[0] : BasketMgr.getCurrentBasket();

        if (currentBasket && currentBasket.allProductLineItems.length > 0) {
            var validShipments = validationHelpers.validateShipments(currentBasket);
            if (!validShipments) {
                var stage = req.currentCustomer.raw.isAuthenticated() ? 'shipping' : 'customer';
                res.json({
                    error: true,
                    cartError: true,
                    fieldErrors: [],
                    serverErrors: [],
                    redirectUrl: URLUtils.https('Checkout-Begin', 'stage', stage).abs().toString()
                });
                this.emit('route:Complete', req, res);
                return null;
            }
            // save the address for registered customer when Stripe payment method if addAddressToMyAccount is checked
            if (req.currentCustomer.addressBook) {
                var PaymentMgr = require('dw/order/PaymentMgr');
                var paymentInstruments = currentBasket.getPaymentInstruments();
                var isStripeProcessor = false;
                for (var i = 0; i < paymentInstruments.length; i++) {
                    var paymentProcessor = PaymentMgr.getPaymentMethod(paymentInstruments[i].paymentMethod).getPaymentProcessor().ID;
                    if (paymentProcessor === 'STRIPE_CREDIT') {
                        isStripeProcessor = true;
                        break;
                    }
                }

                if (isStripeProcessor) {
                    // save all used shipping addresses to address book of the logged in customer if addAddressToMyAccount is checked
                    var form = server.forms.getForm('shipping');
                    var addAddressToMyAccount = 'shippingAddress' in form && 'addressFields' in form.shippingAddress && 'addAddressToMyAccount' in form.shippingAddress.addressFields && 'checked' in form.shippingAddress.addressFields.addAddressToMyAccount && form.shippingAddress.addressFields.addAddressToMyAccount.checked || false;
                    if (addAddressToMyAccount) {
                        var addressHelpers = require('*/cartridge/scripts/helpers/addressHelpers');
                        var allAddresses = [];
                        if (currentBasket.shipments && currentBasket.shipments.length > 0) {
                            collections.forEach(currentBasket.shipments, function (shipment) {
                                if (shipment.shippingAddress) {
                                    allAddresses.push(addressHelpers.copyShippingAddress(shipment.shippingAddress));
                                }
                            });
                        }
                        allAddresses.forEach(function (address) {
                            if (!addressHelpers.checkIfAddressStored(address, req.currentCustomer.addressBook.addresses)) {
                                addressHelpers.saveAddress(address, req.currentCustomer, addressHelpers.generateAddressName(address));
                            }
                        });
                    }
                }
            }
        }

        // GC changes - splitShipment
        var enableSplitShipmentsForGC = corePreferences.getPreference('enableSplitShipmentsForGC') || false;
        if (enableSplitShipmentsForGC && currentBasket) {
            var GC_SHIPMENT_NAME = 'GC-Shipment';
            Transaction.wrap(function () {
                if (currentBasket.getShipment(GC_SHIPMENT_NAME)) {
                    COHelpers.deleteGCShipment(currentBasket);
                }
                // create splitShipments
                if ((currentBasket.productLineItems && currentBasket.productLineItems.length > 0) && (currentBasket.giftCertificateLineItems && currentBasket.giftCertificateLineItems.length > 0)) {
                    COHelpers.splitShipmentsIfGCExists(currentBasket, currentBasket.giftCertificateLineItems);
                }
            });
        }

        // GC Changes - setShippingAddress from Billing
        var isGiftCertEnabled = corePreferences.getPreference('isGiftCertEnabled');
        if (isGiftCertEnabled && currentBasket.giftCertificateLineItems.length > 0 ) {
            var currentBasket = BasketMgr.getCurrentBasket();
            // Used To Set Shipping Address For GCLineitem.
            if (!empty(currentBasket) && currentBasket.giftCertificateLineItems.length > 0 && currentBasket.productLineItems.length === 0) {
                Transaction.wrap(function () {
                    currentBasket.defaultShipment.createShippingAddress();
                    currentBasket.defaultShipment.shippingAddress.setFirstName(currentBasket.billingAddress.getFirstName());
                    currentBasket.defaultShipment.shippingAddress.setLastName(currentBasket.billingAddress.getLastName());
                    currentBasket.defaultShipment.shippingAddress.setAddress1(currentBasket.billingAddress.getAddress1());
                    currentBasket.defaultShipment.shippingAddress.setCity(currentBasket.billingAddress.getCity());
                    currentBasket.defaultShipment.shippingAddress.setStateCode(currentBasket.billingAddress.getStateCode());
                    currentBasket.defaultShipment.shippingAddress.setCountryCode(currentBasket.billingAddress.getCountryCode());
                    currentBasket.defaultShipment.shippingAddress.setPostalCode(currentBasket.billingAddress.getPostalCode() || '');

                });
            }
        }
        // GC Changes ENDS

        // Creating Stripe Payment Instrument for Buy Now
        if(currentBasket.paymentInstruments.length < 1 ) {
            var stripeHelper = require('*/cartridge/scripts/stripe/helpers/stripeHelper');
            var stripeCheckoutHelper = require('*/cartridge/scripts/stripe/helpers/checkoutHelper');
            var PaymentInstrument = require('dw/order/PaymentInstrument');

            var customer = req.currentCustomer.raw;
            var wallet = stripeHelper.getStripeWallet(customer);
            var walletPaymentInstruments = wallet.getPaymentInstruments();
            var defaultPaymentInstrument = stripeHelper.getDefaultOrFirstWalletPaymentInstrument(walletPaymentInstruments);
            // prepare params to create stripe paymentInstruments from defaultPaymentInstrument
            const params = {
                sourceId: defaultPaymentInstrument.UUID,
                cardNumber: defaultPaymentInstrument.creditCardNumber,
                cardHolder: defaultPaymentInstrument.creditCardHolder,
                cardType: defaultPaymentInstrument.creditCardType,
                cardExpMonth: defaultPaymentInstrument.creditCardExpirationMonth,
                cardExpYear: defaultPaymentInstrument.creditCardExpirationYear,
                saveCard: false,
                prUsed: false,
                saveGuessCard: false
            };
            Transaction.wrap(function () {
                stripeCheckoutHelper.createStripePaymentInstrument(currentBasket, PaymentInstrument.METHOD_CREDIT_CARD, params, customer);
                currentBasket.customerEmail = customer.profile.email;
            });
        }

        return next();
    });

module.exports = server.exports();
