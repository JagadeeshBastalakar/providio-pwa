'use strict';

const page = module.superModule;
const server = require('server');

const Money = require('dw/value/Money');
const BasketMgr = require('dw/order/BasketMgr');
const StringUtils = require('dw/util/StringUtils');
const Resource = require('dw/web/Resource');
const URLUtils = require('dw/web/URLUtils');

const {
    validateExpiredTransaction,
    validatePaypalOnCheckout
} = require('*/cartridge/scripts/paypal/middleware');

const {
    getPaypalPaymentInstrument
} = require('*/cartridge/scripts/paypal/helpers/paymentInstrumentHelper');

const {
    createBillingSDKUrl,
    getUrls,
    createConnectWithPaypalUrl
} = require('*/cartridge/scripts/paypal/paypalUtils');

const  {
    validatePaypalShippingAddress
} = require('*/cartridge/scripts/paypal/helpers/addressHelper');

const BillingAgreementModel = require('*/cartridge/models/billingAgreement');
const prefs = require('*/cartridge/config/paypalPreferences');
const paypalConstants = require('*/cartridge/scripts/util/paypalConstants');
var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');

server.extend(page);

//Added this condition to hide the paypal buttons on the site
if (corePreferences.getPreference('paypalEnabled')) {
    server.append('Begin', validatePaypalOnCheckout, validateExpiredTransaction, function (req, res, next) {
        var viewData = res.getViewData();
        var basket = BasketMgr.getCurrentBasket();
        var currency = basket.getCurrencyCode();
        var paypalPaymentInstrument = getPaypalPaymentInstrument(basket);
        var paymentAmount = new Money(0, currency);
        var paypalOrderID = '';
        var amount;
        var isBALimitReached;
        var hasDefaultPaymentMethod;
        var savedPaypalBillingAgreements;
        var paypalEmail;
        var isAccountAlreadyExist = false;
        var activeBAEmail;
        var activeBAID;
        var isVenmoUsed = false;
        var currentStage = viewData.currentStage;

        if (viewData.order && viewData.order.billing && viewData.order.billing.payment && viewData.order.billing.payment.selectedPaymentInstruments && viewData.order.billing.payment.selectedPaymentInstruments.length > 0) {
            var paymentInstruments = viewData.order.billing.payment.selectedPaymentInstruments;
            var isPayPal = false;
            paymentInstruments.forEach(function (paymentInstrument) {
                if (paymentInstrument.paymentMethod === "PayPal") {
                    isPayPal = true;
                    return isPayPal;
                }
            });
            if (isPayPal) {
                // Product Shipping Restrictions Start - checking if product has any shipping restrictions
                if (corePreferences.getPreference('shippingRestrictionEnabled')) {
                    var productLineItems = basket.productLineItems;
                    var shippingAddressRestriction = false;
                    for (var i = 0; i < productLineItems.length; i++) {
                        var product = productLineItems[i].product;
                        if (product && 'productShippingRestriction' in product.custom && product.custom.productShippingRestriction && !empty(basket.shipments[0].shippingAddress.countryCode.value)) {
                            if (!product.custom.productShippingRestriction.value.includes(basket.shipments[0].shippingAddress.countryCode.value)) {
                                shippingAddressRestriction = true;
                                break;
                            }
                        }
                    }

                    if (shippingAddressRestriction && currentStage === 'placeOrder') {
                        viewData.shippingAddressRestriction = shippingAddressRestriction;
                        res.redirect(URLUtils.url('Checkout-Begin', 'stage', 'shipping', true));
                        return next();
                    }
                }

                // Product Shipping Restrictions - END

                var validatedPaypalAddress = validatePaypalShippingAddress(basket);
                if (!validatedPaypalAddress && currentStage === 'placeOrder') {
                    res.redirect(URLUtils.url('Checkout-Begin', 'stage', 'shipping', 'invalidshippingaddress', true));
                    return next();
                }
                var isPaypalShippingError = !validatedPaypalAddress && 'invalidshippingaddress' in req.querystring && req.querystring.invalidshippingaddress ? req.querystring.invalidshippingaddress : false;
                viewData.isPaypalShippingError = isPaypalShippingError;
                viewData.paypalShippingError = isPaypalShippingError ? Resource.msg('error.avatax.address', 'checkout', '') : '';
            } else {
                viewData.isPaypalShippingError = false;
                viewData.paypalShippingError = '';
            }
        } else {
            viewData.isPaypalShippingError = false;
            viewData.paypalShippingError = '';
        }

        if (customer.authenticated && prefs.billingAgreementEnabled) {
            var billingAgreementModel = new BillingAgreementModel();
            savedPaypalBillingAgreements = billingAgreementModel.getBillingAgreements(true);
            isBALimitReached = billingAgreementModel.isBaLimitReached();
            hasDefaultPaymentMethod = !empty(savedPaypalBillingAgreements);
            if (paypalPaymentInstrument) {
                isAccountAlreadyExist = billingAgreementModel.isAccountAlreadyExist(paypalPaymentInstrument.custom.currentPaypalEmail);
            }
        }

        if (paypalPaymentInstrument) {
            if (!empty(paypalPaymentInstrument.custom.PP_API_ActiveBillingAgreement)) {
                var activeBillingAgreement = JSON.parse(paypalPaymentInstrument.custom.PP_API_ActiveBillingAgreement);
                activeBAEmail = activeBillingAgreement.email;
                activeBAID = activeBillingAgreement.baID;
                // Checkout from PDP/Minicart/Cart
                if (activeBillingAgreement.default && activeBillingAgreement.saveToProfile) {
                    hasDefaultPaymentMethod = true;
                }
            }
            amount = paypalPaymentInstrument.paymentTransaction.amount.value;
            paymentAmount = new Money(amount, currency);
            paypalEmail = paypalPaymentInstrument.custom.currentPaypalEmail;
            isVenmoUsed = paypalPaymentInstrument.custom.paymentId === paypalConstants.PAYMENT_METHOD_ID_VENMO;
            if (paypalPaymentInstrument.custom.paypalOrderID) {
                paypalOrderID = paypalPaymentInstrument.custom.paypalOrderID;
            }
        }

        res.setViewData({
            paypal: {
                paymentAmount: StringUtils.formatMoney(paymentAmount),
                prefs: prefs,
                paypalEmail: paypalEmail,
                partnerAttributionId: prefs.partnerAttributionId,
                buttonConfig: prefs.paypalBillingButtonConfig,
                customerPaypalPaymentInstruments: savedPaypalBillingAgreements,
                hasDefaultPaymentMethod: hasDefaultPaymentMethod,
                paypalOrderID: paypalOrderID,
                isBALimitReached: isBALimitReached,
                sdkUrl: createBillingSDKUrl(),
                paypalUrls: JSON.stringify(getUrls()),
                isAccountAlreadyExist: isAccountAlreadyExist,
                activeBAEmail: activeBAEmail,
                activeBAID: activeBAID,
                // Used only for 'Connect with Paypal' feature
                connectWithPaypalButtonUrl: createConnectWithPaypalUrl(res.viewData.oAuthReentryEndpoint),
                connectWithPaypalStaticImageLink: prefs.connectWithPaypalStaticImageLink,
                connectWithPaypalStaticImageAlt: Resource.msg('paypal.connect.with.paypal.image.alt', 'locale', null),
                isVenmoUsed: isVenmoUsed
            }
        });
        next();
    });
}

module.exports = server.exports();
