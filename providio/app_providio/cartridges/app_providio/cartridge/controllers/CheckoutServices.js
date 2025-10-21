'use strict';

/* eslint-disable */
var server = require('server');
server.extend(module.superModule);

var csrfProtection = require('*/cartridge/scripts/middleware/csrf');
var recaptchaProtection = require('*/cartridge/scripts/recaptcha/middleware/recaptcha');

/**
 * This route is extended to handle:
 * MultiShipments
 * google services : reCaptcha feature
*/
server.prepend(
    'SubmitPayment',
    server.middleware.https,
    csrfProtection.validateAjaxRequest,
    recaptchaProtection,
    function (req, res, next) {
        var BasketMgr = require('dw/order/BasketMgr');
        var URLUtils = require('dw/web/URLUtils');
        var Resource = require('dw/web/Resource');
        var validationHelpers = require('*/cartridge/scripts/helpers/basketValidationHelpers');
        var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
        var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
        var currentBasket = BasketMgr.getCurrentBasket();
        if (!currentBasket) {
            res.json({
                redirectUrl: URLUtils.url('Cart-Show').toString(),
                error: true
            });

            return next();
        }

        var orderEmail = COHelpers.getOrderEmail(currentBasket);

        /* If a GuestCustomer enters their email and did payment after 30mins or more, then email is becoming Null.
        Redirecting to Checkout-Begin, If orderEmail is Null. */
        var validatecustomeremail = (orderEmail == null);
        if (validatecustomeremail) {
            res.json({
                error: true,
                stage: 'customer',
                redirectUrl: URLUtils.url('Checkout-Begin', 'stage', 'customer').toString(),
            });
            this.emit('route:Complete', req, res);
            return null;
        }

        // validate shipments
        if (currentBasket && currentBasket.allProductLineItems.length > 0 && corePreferences.getPreference('paymentProvider') != 'braintree') {
            var validShipments = validationHelpers.validateShipments(currentBasket);

            if (!validShipments) {
                res.json({
                    error: true,
                    cartError: true,
                    fieldErrors: [],
                    serverErrors: [],
                    redirectUrl: URLUtils.https('Checkout-Begin', 'stage', 'shipping').abs().toString()
                });
                this.emit('route:Complete', req, res);
                return null;
            }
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

        return next();
});


/**
*This Route is extended to set the customer email to basket when a registered user places an order through express PayPal
*/
server.append('SubmitPayment', server.middleware.https, function (req, res, next) {
    var BasketMgr = require('dw/order/BasketMgr');
    var URLUtils = require('dw/web/URLUtils');
    var Transaction = require('dw/system/Transaction');
    var currentBasket = BasketMgr.getCurrentBasket();
    var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');

    // Storing the registered customer email to basket if user is coming from express paypal
    var customer = req.currentCustomer.raw;
    var viewData = res.getViewData();
    var paymentMethod = viewData.paymentMethod;
    if (customer && currentBasket && customer.authenticated && customer.profile && paymentMethod && paymentMethod.value == 'PayPal') {
        Transaction.wrap(function () {
            currentBasket.setCustomerEmail(customer.profile.email);
        });
    }

    this.on('route:BeforeComplete', function (req, res) {
        try {
            var currentBasket = BasketMgr.getCurrentBasket();
            var viewData = res.getViewData();
            var billingPhoneNumber, countryPhoneCode;
            var billingForm = server.forms.getForm('billing');
            var billingAddress = currentBasket.billingAddress;
            var formErrors = require('*/cartridge/scripts/formErrors');
            var contactInfoFormErrors = formErrors.validatePhoneNumber(billingForm.contactInfoFields, billingForm.addressFields.country.selectedOption);
            if (contactInfoFormErrors) {
                if(!viewData.fieldErrors) {
                    viewData.fieldErrors = [];
                }
                if (Object.keys(contactInfoFormErrors).length) {
                    viewData.fieldErrors.push(contactInfoFormErrors);
                    viewData.error = true
                }
            }

            if (billingAddress && !empty(billingAddress.phone)  && (!viewData.fieldErrors || (viewData.fieldErrors && empty(viewData.fieldErrors[0]))) ){
                var countries = dw.system.Site.getCurrent().getCustomPreferenceValue('countriesGroup');
                //Not required to modify phone number for these countries
                var isPhoneNumberDiff = false;
                if(billingAddress.phone && billingForm.contactInfoFields && billingForm.contactInfoFields.phone ){
                        if(billingAddress.phone.includes('+')){
                            billingPhoneNumber = billingAddress.phone.split(' ')[1];
                        } else {
                            billingPhoneNumber = billingAddress.phone;
                        }
                        //when using sezzle payment method shipping
                        if(billingPhoneNumber!=billingForm.contactInfoFields.phone.htmlValue) {
                            billingPhoneNumber = billingForm.contactInfoFields.phone.htmlValue;
                            isPhoneNumberDiff = true;
                        }
                }
                if (billingForm.addressFields && billingForm.addressFields.countryPhoneNumCode) {
                    //if country phone code exist then we are appending to existing phone
                    if (countries.indexOf(billingAddress.countryCode.value.toString().toUpperCase()) == -1) {
                        countryPhoneCode = billingForm.addressFields.countryPhoneNumCode && empty(billingForm.addressFields.countryPhoneNumCode.value) ? '' : billingForm.addressFields.countryPhoneNumCode.value;
                        countryPhoneCode = !billingAddress.phone.includes('+') && countryPhoneCode.toString().includes('+') ? countryPhoneCode : '+' + countryPhoneCode.toString().trim();
                        countryPhoneCode = '+' + countryPhoneCode.replace(/\D/g, '')
                        Transaction.wrap(function () {
                            billingAddress.setPhone(countryPhoneCode + ' ' + billingPhoneNumber);
                        });

                        if (billingPhoneNumber && countryPhoneCode) {
                            viewData.order.billing.billingAddress.address.phone = billingPhoneNumber;
                            viewData.order.billing.billingAddress.address.countryPhoneNumCode = countryPhoneCode;
                        } else if (!empty(viewData.order.billing.billingAddress.address.phone) && viewData.order.billing.billingAddress.address.phone.toString().includes('+')) {
                            viewData.order.billing.billingAddress.address.countryPhoneNumCode = viewData.order.billing.billingAddress.address.phone.toString().split(' ')[0];;
                            viewData.order.billing.billingAddress.address.phone = viewData.order.billing.billingAddress.address.phone.toString().split(' ')[1];
                        }
                    } else if(isPhoneNumberDiff || (billingAddress.countryCode && countries.indexOf(billingAddress.countryCode.value.toString().toUpperCase()) != -1)  ) {
                        Transaction.wrap(function () {
                            billingAddress.setPhone(billingPhoneNumber);
                        });
                        viewData.order.billing.billingAddress.address.countryPhoneNumCode = '';
                        viewData.order.billing.billingAddress.address.phone = billingPhoneNumber;
                    }

                    if (viewData.order && viewData.order.shipping.length > 0 && viewData.order.shipping[0].shippingAddress && !empty(viewData.order.shipping[0].shippingAddress.phone) && viewData.order.shipping[0].shippingAddress.phone.toString().includes('+')) {
                        viewData.order.shipping[0].shippingAddress.countryPhoneNumCode = viewData.order.shipping[0].shippingAddress.phone.split(' ')[0];
                        viewData.order.shipping[0].shippingAddress.phone = viewData.order.shipping[0].shippingAddress.phone.split(' ')[1];
                    }


                } else if(billingAddress.countryCode && countries.indexOf(billingAddress.countryCode.value.toString().toUpperCase()) != -1) {
                    Transaction.wrap(function () {
                        billingAddress.setPhone(billingPhoneNumber);
                    });
                    viewData.order.billing.billingAddress.address.countryPhoneNumCode = '';
                    viewData.order.billing.billingAddress.address.phone = billingPhoneNumber;
                    if (viewData.order && viewData.order.shipping.length > 0 && viewData.order.shipping[0].shippingAddress && !empty(viewData.order.shipping[0].shippingAddress.phone) && viewData.order.shipping[0].shippingAddress.phone.toString().includes('+')) {
                        viewData.order.shipping[0].shippingAddress.countryPhoneNumCode = viewData.order.shipping[0].shippingAddress.phone.split(' ')[0];
                        viewData.order.shipping[0].shippingAddress.phone = viewData.order.shipping[0].shippingAddress.phone.split(' ')[1];
                    }
                }
            }
            viewData.storePickupID = storeHelpers.getStorePickupMethodID(session.currency.currencyCode);
            res.setViewData(viewData);
        } catch (err) {
            res.setStatusCode(500);
            res.json({
                error: true,
                redirectUrl: URLUtils.url('Checkout-Begin').toString()
            });
            return;
        }
    });

    return next();
});

/**
*This Route will remove the Applied GC code from Billing Page
*/
server.get('RemoveGiftCertificate', server.middleware.https, function (req, res, next) {
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
    var isGiftCertEnabled = corePreferences.getPreference('isGiftCertEnabled');
    if (isGiftCertEnabled) {
        var Locale = require('dw/util/Locale');
        var Transaction = require('dw/system/Transaction');
        var BasketMgr = require('dw/order/BasketMgr')
        var Resource = require('dw/web/Resource');
        var OrderModel = require('*/cartridge/models/order');
        var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
        var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');

        var giftCertCode = req.querystring.giftCertificateID;
        if (!empty(giftCertCode)) {
            var currentBasket = BasketMgr.getCurrentOrNewBasket();
            var paymentForm = server.forms.getForm('billing');

            var response = Transaction.wrap(function () {
                COHelpers.removeGiftCertificatePaymentInstrument(currentBasket, giftCertCode);
                basketCalculationHelpers.calculateTotals(currentBasket);
                return true;
            });

            paymentForm.clear();
            var renderedGiftCertHtml = COHelpers.getRenderedGCInstruments(req, currentBasket, paymentForm);

            var currentLocale = Locale.getLocale(req.locale.id);
            var basketModel = new OrderModel(
                currentBasket,
                {countryCode: currentLocale.country, containerView: 'basket' }
            );

            if (response) {
                res.json({
                    success: true,
                    renderedGiftCertHtml: renderedGiftCertHtml,
                    order: basketModel
                });
            }
        } else {
            res.json({
                error: true,
                errorMessage: Resource.msg('billinggiftcert.giftcertinvalid', 'giftcert', null)
            });
        }
    }

    return next();
});

/**
 * This route is used to Check Balance Using GC Code.
 */
server.get('CheckBalance', function (req, res, next) {
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
    var isGiftCertEnabled = corePreferences.getPreference('isGiftCertEnabled');
    if (isGiftCertEnabled) {
        var formatMoney = require('dw/util/StringUtils').formatMoney;
        var GiftCertificateMgr = require('dw/order/GiftCertificateMgr');
        var Resource = require('dw/web/Resource');

        var giftCertCode = req.querystring.giftCertCode;
        // fetch the gift certificate
        var giftCertificate = GiftCertificateMgr.getGiftCertificateByCode(giftCertCode);
        if (giftCertificate && giftCertificate.isEnabled()) {
            res.json({
                giftCertificate: {
                    ID: giftCertificate.getGiftCertificateCode(),
                    balance: Resource.msgf('billing.giftcertbalance','giftcert', null, formatMoney(giftCertificate.getBalance()))
                }
            });
        } else {
            res.json({
                error: Resource.msg('billing.giftcertinvalid', 'giftcert', null)
            });
        }
    }

    return next();
});

/**
 * This route is used to Apply the GC Code
 */
server.post('AddGiftCertificate', server.middleware.https, csrfProtection.validateAjaxRequest, function (req, res, next) {
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
    var isGiftCertEnabled = corePreferences.getPreference('isGiftCertEnabled');
    if (isGiftCertEnabled) {
        var GiftCertificateMgr = require('dw/order/GiftCertificateMgr');
        var Money = require('dw/value/Money');
        var Locale = require('dw/util/Locale');
        var URLUtils = require('dw/web/URLUtils');
        var CSRFProtection = require('dw/web/CSRFProtection');
        var Logger = require('dw/system/Logger');
        var BasketMgr = require('dw/order/BasketMgr')
        var Transaction = require('dw/system/Transaction');
        var Resource = require('dw/web/Resource');
        var SystemObjectMgr = require('dw/object/SystemObjectMgr');
        var collections = require('*/cartridge/scripts/util/collections');
        var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
        var formErrors = require('*/cartridge/scripts/formErrors');
        var AccountModel = require('*/cartridge/models/account');
        var OrderModel = require('*/cartridge/models/order');
        var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');

        var gcBalanceTotal = 0;
        var result = null;
        var accountlanding = (req.querystring.accountlanding ? req.querystring.accountlanding : false);
        var customerNumber = null;
        if (req.currentCustomer.raw.authenticated) {
            customerNumber = req.currentCustomer.profile.customerNo;
        }
        var paymentForm = server.forms.getForm('billing');
        var giftCertCode = paymentForm.giftCertFields.giftCertCode;
        var orderBalance;

        var currentBasket = BasketMgr.getCurrentOrNewBasket();
        if (!currentBasket) {
            res.json({
                error: true,
                redirectUrl: URLUtils.url('Cart-Show').toString()
            });
            return next();
        } else if (giftCertCode.value == null) {
            giftCertCode.valid = false;
            giftCertCode.error = Resource.msg('billinggiftcert.giftcertinvalid', 'giftcert', null);
            paymentForm.valid = false;

            res.json({
                fields: formErrors.getFormErrors(paymentForm)
            });
            return next();
        } else if (giftCertCode.value != null) {
            var redeemGCCode = true;
            if (!accountlanding && currentBasket.getGiftCertificatePaymentInstruments().size() > 0) {
                var giftCertTotal = new Money(0.0, currentBasket.getCurrencyCode());
                var gcPaymentInstrs = currentBasket.getGiftCertificatePaymentInstruments().iterator();
                while (gcPaymentInstrs.hasNext()) {
                    var orderGCPI = gcPaymentInstrs.next();
                    giftCertTotal = giftCertTotal.add(orderGCPI.getPaymentTransaction().getAmount());
                }

                var orderTotal = currentBasket.totalNetPrice.add(currentBasket.totalTax);
                orderBalance = orderTotal.subtract(giftCertTotal);
                if (orderBalance.value === 0) {
                    redeemGCCode = false;
                    result = Resource.msg('billinggiftcert.giftcertexceed', 'giftcert', null);
                }
            } else {
                orderBalance = currentBasket.totalNetPrice.add(currentBasket.totalTax);
            }
            if (redeemGCCode) {
                var gc = GiftCertificateMgr.getGiftCertificateByCode(giftCertCode.value);
                if (!gc || !gc.isEnabled() || (gc.getStatus() === gc.STATUS_PENDING)) { // make sure exists
                    result = Resource.msg('billinggiftcert.giftcertinvalid', 'giftcert', null);
                } else if (gc.getStatus() === gc.STATUS_REDEEMED) { // make sure it has not been fully redeemed
                    result = Resource.msg('billinggiftcert.giftcertnofunds', 'giftcert', null);
                } else if (gc.balance.currencyCode !== currentBasket.getCurrencyCode()) { // make sure the GC is in the right currency
                    result = Resource.msg('billing.GIFTCERTIFICATE_CURRENCY_MISMATCH', 'giftcert', null);
                } else if ('externalCustomerNumber' in gc.custom && gc.custom.externalCustomerNumber !== customerNumber) {
                    result = 'Gift card belongs to a different customer';
                } else if (accountlanding) {
                    var gcBalance = 0;
                    var csrf = {
                        tokenName: CSRFProtection.getTokenName(),
                        token: CSRFProtection.generateToken()
                    };
                    try {
                        var customerGiftCards = SystemObjectMgr.querySystemObjects('GiftCertificate', 'custom.externalCustomerNumber={0} and status!=3', null, customerNumber).asList();
                        var gcCodeMatched = false;
                        if (customerGiftCards != null) {
                            collections.forEach(customerGiftCards, function (giftCard) {
                                gcBalance += giftCard.getBalance().value;
                                if (giftCard.giftCertificateCode === giftCertCode.value) {
                                    gcCodeMatched = true;
                                    result = Resource.msg('account.already.redeemed', 'giftcert', null);
                                }
                            });
                        }
                        if (!gcCodeMatched) {
                            Transaction.wrap(function () {
                                gc.custom.externalCustomerNumber = customerNumber;
                                result = req.session.currency.symbol + gc.getBalance().value.toFixed(2) + Resource.msg('account.amount.redeemed', 'giftcert', null);
                                gcBalance += gc.getBalance().value;
                            });
                        }
                    } catch (ex) {
                        Logger.error('Error in fetching giftcards CheckoutServices.js : {0}', ex.message);
                    }
                    res.json({
                        error: false,
                        message: result,
                        gcBalance: gcBalance.toFixed(2),
                        csrf_token: csrf.token
                    });

                    return next();
                } else {
                    Transaction.wrap(function () {
                        COHelpers.createGiftCertificatePaymentInstrument(currentBasket, gc);
                        basketCalculationHelpers.calculateTotals(currentBasket);
                        if (customerNumber) {
                            gc.custom.externalCustomerNumber = customerNumber;
                        }
                    });

                    paymentForm.clear();
                    var renderedGiftCertHtml = COHelpers.getRenderedGCInstruments(req, currentBasket, paymentForm);
                    var currentLocale = Locale.getLocale(req.locale.id);
                    var basketModel = new OrderModel(
                        currentBasket, {
                        countryCode: currentLocale.country,
                        containerView: 'basket'
                    }
                    );

                    var gcPITotalPrice = basketModel.gcPaymentInstrument.total;
                    if (customerNumber) {
                        gcBalanceTotal = AccountModel.getGiftCardBalance(customerNumber);
                        if (gcPITotalPrice != null) {
                            gcBalanceTotal = gcPITotalPrice < gcBalanceTotal ? gcBalanceTotal - gcPITotalPrice : gcPITotalPrice - gcBalanceTotal;
                        }
                    } else if (basketModel.gcPaymentInstrument != null && basketModel.gcPaymentInstrument.gcPIs) {
                        var gcPIs = basketModel.gcPaymentInstrument.gcPIs;
                        var lastRedeemedGC = gcPIs[gcPIs.length - 1];
                        var lastRedeemedGCAmount = lastRedeemedGC.value;
                        var lastRedeemedGCValue = lastRedeemedGC.giftCertCode != null ? GiftCertificateMgr.getGiftCertificateByCode(lastRedeemedGC.giftCertCode).getBalance().value : '';
                        if (lastRedeemedGCValue >= lastRedeemedGCAmount) {
                            gcBalanceTotal = lastRedeemedGCValue - lastRedeemedGCAmount;
                        }
                    }

                    res.json({
                        renderedGiftCertHtml: renderedGiftCertHtml,
                        order: basketModel,
                        error: false,
                        gcBalanceTotal: gcBalanceTotal.toFixed(2)
                    });
                    return next();
                }
            }
        }

        res.json({
            error: true,
            errorMessage: result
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
    'PlaceOrder',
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
        var currentBasket = BasketMgr.getCurrentBasket();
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
            Transaction.wrap(function(){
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
        if (isGiftCertEnabled) {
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

    return next();
});

/**
 * This route extended to handle:
 * GiftCertificate : checking if order total is redeemed fully from GC or not
 */
server.append('SubmitCustomer', server.middleware.https, function (req, res, next) {
    this.on('route:BeforeComplete', function (req, res) {
        var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
        var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');
        var isGiftCertEnabled = corePreferences.getPreference('isGiftCertEnabled');
        var viewData = res.getViewData();
        var currentCurrency = session.currency.currencyCode;
        var storePickupID = storeHelpers.getStorePickupMethodID(currentCurrency);
        if(isGiftCertEnabled) {
            var BasketMgr = require('dw/order/BasketMgr')
            var currentBasket = BasketMgr.getCurrentBasket();
            var basketModel = viewData && viewData.order || null;
            if (!basketModel) {
                var OrderModel = require('*/cartridge/models/order');
                var Locale = require('dw/util/Locale');
                var usingMultiShipping = req.session.privacyCache.get('usingMultiShipping');
                if (usingMultiShipping === true && currentBasket.shipments.length < 2) {
                    req.session.privacyCache.set('usingMultiShipping', false);
                    usingMultiShipping = false;
                }

                var currentLocale = Locale.getLocale(req.locale.id);
                basketModel = new OrderModel(
                    currentBasket,
                    { usingMultiShipping: usingMultiShipping, countryCode: currentLocale.country, containerView: 'basket' }
                );
            }
            var orderIsPaid = basketModel.orderIsPaid ? basketModel.orderIsPaid : false;
            viewData.orderIsPaid = orderIsPaid;
        }
        viewData.storePickupID = storePickupID;

        var customerData = res.getViewData();
        if (customerData.order && customerData.order.shipping.length > 0 && customerData.order.shipping[0].shippingAddress && !empty(customerData.order.shipping[0].shippingAddress.phone) && customerData.order.shipping[0].shippingAddress.phone.toString().includes('+')) {
            customerData.order.shipping[0].shippingAddress.countryPhoneNumCode = customerData.order.shipping[0].shippingAddress.phone.split(' ')[0];
            customerData.order.shipping[0].shippingAddress.phone = customerData.order.shipping[0].shippingAddress.phone.split(' ')[1];
        }
        if (customerData.order&& customerData.order.billing &&  customerData.order.billing.billingAddress &&  customerData.order.billing.billingAddress.address && customerData.order.billing.billingAddress.address.phone && customerData.order.billing.billingAddress.address.phone.toString().includes('+') ) {
            customerData.order.billing.billingAddress.address.phone = customerData.order.billing.billingAddress.address.phone.split(' ')[0];
            customerData.order.billing.billingAddress.address.countryPhoneNumCode = customerData.order.billing.billingAddress.address.phone.split(' ')[1];;
        }
        res.setViewData(customerData);
    });

    return next();
});

/**
 * Validates the given form and creates response JSON if there are errors.
 * @param {string} form - the customer form to validate
 * @return {Object} validation result
 */
function validateCustomerForm(form) {
    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');

    var result = COHelpers.validateCustomerForm(form);

    if (result.formFieldErrors.length) {
        result.customerForm.clear();
        // prepare response JSON with form data and errors
        result.json = {
            form: result.customerForm,
            fieldErrors: result.formFieldErrors,
            serverErrors: [],
            error: true
        };
    }

    return result;
}

/**
 * Handles the route:BeforeComplete for a customer form submission.
 * @param {Object} req - request
 * @param {Object} res - response
 * @param {Object} accountModel - Account model object to include in response
 * @param {string} redirectUrl - redirect URL to send back to client
 */
function handleCustomerRouteBeforeComplete(req, res, accountModel, redirectUrl) {
    var URLUtils = require('dw/web/URLUtils');
    var BasketMgr = require('dw/order/BasketMgr');
    var Locale = require('dw/util/Locale');
    var Transaction = require('dw/system/Transaction');
    var OrderModel = require('*/cartridge/models/order');

    var customerData = res.getViewData();
    var currentBasket = BasketMgr.getCurrentBasket();
    if (!currentBasket) {
        res.json({
            error: true,
            cartError: true,
            fieldErrors: [],
            serverErrors: [],
            redirectUrl: URLUtils.url('Cart-Show').toString()
        });
        return;
    }

    Transaction.wrap(function () {
        currentBasket.setCustomerEmail(customerData.customer.email.value);
    });

    var usingMultiShipping = req.session.privacyCache.get('usingMultiShipping');
    if (usingMultiShipping === true && currentBasket.shipments.length < 2) {
        req.session.privacyCache.set('usingMultiShipping', false);
        usingMultiShipping = false;
    }

    var currentLocale = Locale.getLocale(req.locale.id);
    var basketModel = new OrderModel(
        currentBasket,
        { usingMultiShipping: usingMultiShipping, countryCode: currentLocale.country, containerView: 'basket' }
    );

    res.json({
        customer: accountModel,
        error: false,
        order: basketModel,
        csrfToken: customerData.csrfToken,
        redirectUrl: redirectUrl
    });
}

/**
 * This route is replaced to support
 * 1. buyNow Flow, If product list is created before login then the same list will be moved to Logged in user
 * 2. GC skipping shipping page
 */
server.replace('LoginCustomer', server.middleware.https, csrfProtection.validateAjaxRequest, function (req, res, next) {
    var ProductListMgr = require('dw/customer/ProductListMgr');
    var ProductList = require('dw/customer/ProductList');
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
    try {
        var productListCustomer = req.currentCustomer.raw;
        // get anonymous user productList
        var guestList = ProductListMgr.getProductLists(productListCustomer, ProductList.TYPE_CUSTOM_1);

        var Resource = require('dw/web/Resource');
        var Transaction = require('dw/system/Transaction');
        var apiCsrfProtection = require('dw/web/CSRFProtection');
        var accountHelpers = require('*/cartridge/scripts/helpers/accountHelpers');
        var productListHelper = require('*/cartridge/scripts/productList/productListHelpers');
        var cartHelper = require('*/cartridge/scripts/cart/cartHelpers');

        // validate registered customer form
        var coRegisteredCustomerForm = server.forms.getForm('coRegisteredCustomer');
        var result = validateCustomerForm(coRegisteredCustomerForm);
        if (result.json) {
            res.json(result.json);
            return next();
        }

        // login the registered customer
        var viewData = result.viewData;
        var customerForm = result.customerForm;
        var formFieldErrors = result.formFieldErrors;

        viewData.customerLoginResult = accountHelpers.loginCustomer(customerForm.email.value, customerForm.password.value, false);
        if (viewData.customerLoginResult.error) {
            // add customer error message for invalid password
            res.json({
                form: customerForm,
                fieldErrors: formFieldErrors,
                serverErrors: [],
                customerErrorMessage: Resource.msg('error.message.login.wrong', 'checkout', null),
                error: true
            });
            return next();
        }

        // buy now flow - if user is from buyNow and logs in then moving guest productList to registered user
        if (corePreferences.getPreference('enableBuyNow')) {
            Transaction.wrap(function () {
                // assign authenticated customer to guest
                productListCustomer = viewData.customerLoginResult.authenticatedCustomer;

                // checkout the productList exist with the logged in customer if not create it
                var LoggedInProductList = ProductListMgr.getProductLists(productListCustomer, ProductList.TYPE_CUSTOM_1);
                var newList = false;
                if (LoggedInProductList.empty) {
                    LoggedInProductList = ProductListMgr.createProductList(productListCustomer, ProductList.TYPE_CUSTOM_1);
                    LoggedInProductList.setName('userBasket');
                    newList = true;
                    cartHelper.mergeProductlists(LoggedInProductList, guestList, req, { type: 100 }, newList);
                } else {
                    cartHelper.mergeProductlists(LoggedInProductList, guestList, req, { type: 100 }, newList);
                }
            });
        }

        // on login the session transforms so we need to retrieve new tokens
        viewData.csrfToken = apiCsrfProtection.generateToken();

        res.setViewData(viewData);

        this.on('route:BeforeComplete', function (req, res) { // eslint-disable-line no-shadow
            var AccountModel = require('*/cartridge/models/account');
            var URLUtils = require('dw/web/URLUtils');
            var BasketMgr = require('dw/order/BasketMgr');

            var viewData = res.getViewData();
            var currentBasket = BasketMgr.getCurrentBasket();
            var accountModel = new AccountModel(viewData.customerLoginResult.authenticatedCustomer);
            var redirectUrl = URLUtils.https('Checkout-Begin', 'stage', 'shipping').abs().toString();

            // for gc skipping shipping section
            if (!viewData.error && currentBasket.getProductLineItems().size() === 0 && currentBasket.giftCertificateLineItems.size() > 0){
                var redirectUrl = URLUtils.https('Checkout-Begin', 'stage', 'payment').abs().toString();
                viewData.redirectUrl = redirectUrl;
                res.setViewData(viewData);
            }
            handleCustomerRouteBeforeComplete(req, res, accountModel, redirectUrl);
        });
    } catch (e) {
        res.json({
            form: customerForm,
            fieldErrors: formFieldErrors,
            serverErrors: [],
            customerErrorMessage: Resource.msg('error.message.login.wrong', 'checkout', null),
            error: true
        });
        return next();
    }

    return next();
})

module.exports = server.exports();
