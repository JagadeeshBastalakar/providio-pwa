'use strict';

var server = require('server');
server.extend(module.superModule);

var Locale = require('dw/util/Locale');

/**
 * This function extended to handle
 * 1.Gc Feature (checkout flow normally whenever user applies gift card and come back to shipping stage for entering new address)
 * @param {middleware} - server.middleware.https
 * @param {serverfunction} - append
 */
server.append('UpdateShippingMethodsList', server.middleware.https, function (req, res, next) {
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
    var BasketMgr = require('dw/order/BasketMgr');
    var currentBasket = BasketMgr.getCurrentBasket();

    // GC changes STARTS
    var isGiftCertEnabled = corePreferences.getPreference('isGiftCertEnabled');
    if (isGiftCertEnabled && currentBasket.giftCertificatePaymentInstruments && currentBasket.giftCertificatePaymentInstruments.length > 0) {
        updateGcTransaction(currentBasket, res);
    }
    // GC changes ENDS

    return next();
});

/**
 * This route is extended to handle:
 * 1.Bopis feature
 * 2.Gc feature
*/
server.append('SubmitShipping', function (req, res, next) {
    var viewData = res.getViewData();
    var form = server.forms.getForm('shipping');
    var addressFields = form.shippingAddress.addressFields
    var countries = dw.system.Site.getCurrent().getCustomPreferenceValue('countriesGroup');
    var BasketMgr = require('dw/order/BasketMgr');
    var currentBasket = BasketMgr.getCurrentBasket();
    if(currentBasket && viewData.shippingMethod == null) {
        viewData.shippingMethod = currentBasket.defaultShipment.shippingMethodID;
    }

    // To update summary page through client side.
    if (addressFields.countryPhoneNumCode && countries.indexOf(addressFields.country.value.toString().toUpperCase()) == -1 && viewData.address && !empty(viewData.address.phone)) {
        var countryPhoneCode = "";
        //if country phone code exist then appending to existing phone
        if (addressFields.countryPhoneNumCode.value != '' && addressFields.countryPhoneNumCode.value != null) {
            countryPhoneCode = addressFields.countryPhoneNumCode.value;
            countryPhoneCode = countryPhoneCode.toString().includes('+') ? countryPhoneCode : '+' + countryPhoneCode.toString().trim();
        }
        if (!viewData.address.phone.startsWith(countryPhoneCode)) {
            viewData.address.phone = countryPhoneCode + ' ' + addressFields.phone.value;
        }
    }

    viewData.isGift = form.shippingAddress.isGift.checked || currentBasket.defaultShipment.gift;

    viewData.giftMessage = viewData.isGift ? (form.shippingAddress.giftMessage.value || currentBasket.defaultShipment.giftMessage) : "";

    res.setViewData(viewData);

    this.on('route:BeforeComplete', function (req, res) {
        var viewData = res.getViewData();
        var basketModel = (viewData && viewData.order) || null;
        var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
        var BasketMgr = require('dw/order/BasketMgr');
        var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
        var URLUtils = require('dw/web/URLUtils');
        var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');

        var currentBasket = BasketMgr.getCurrentBasket();
        // Bopis implementation STARTS
        var isPickupInStoreEnabled = corePreferences.getPreference('enableStorePickUp');
        if (isPickupInStoreEnabled) {
            var AccountModel = require('*/cartridge/models/account');
            var currentCurrency = session.currency.currencyCode;
            var storePickupID = storeHelpers.getStorePickupMethodID(currentCurrency);
            // check storeID in viewData
            var storeId = viewData.storeId;
            if (storeId) {
                var ShippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
                var StoreMgr = require('dw/catalog/StoreMgr');

                var store = storeId ? StoreMgr.getStore(storeId) : null;
                var viewDataShipmentUUID = viewData.shipmentUUID;
                var viewDataShipment = viewDataShipmentUUID ? ShippingHelper.getShipmentByUUID(currentBasket, viewDataShipmentUUID) : currentBasket.defaultShipment;

                    if (storeId && store && viewDataShipment.shippingMethod.custom.storePickupEnabled) {
                    storeHelpers.saveStoreAddressInShipment(viewDataShipment);
                }

                COHelpers.recalculateBasket(currentBasket);

                // if basket model is not present then call/execute the order model again
                if (!basketModel) {
                    basketModel = COHelpers.getOrderModel(currentBasket, req);
                }

                res.json({
                    customer: new AccountModel(req.currentCustomer),
                    order: basketModel,
                    form: server.forms.getForm('shipping'),
                    storePickupID: storePickupID
                });
            }
        }
        // Bopis implementation ENDS

        // GC changes STARTS
        var isGiftCertEnabled = corePreferences.getPreference('isGiftCertEnabled');
        if (isGiftCertEnabled && currentBasket.giftCertificatePaymentInstruments && currentBasket.giftCertificatePaymentInstruments.length > 0) {
            var GiftCertificatePIModel = require('*/cartridge/models/giftCertificatePaymentInstrument');
            var renderTemplateHelper = require('*/cartridge/scripts/renderTemplateHelper');
            var formatMoney = require('dw/util/StringUtils').formatMoney;
            var Money = require('dw/value/Money');
            var HashMap = require('dw/util/HashMap');
            var Template = require('dw/util/Template');
             // Re-calculate the payments.
            COHelpers.calculatePaymentTransaction(currentBasket);
            // if basket model is not present then call/execute the order model again
            if (!basketModel) {
                basketModel = COHelpers.getOrderModel(currentBasket, req);
            }
            basketModel.gcPaymentInstrument = new GiftCertificatePIModel(currentBasket.giftCertificatePaymentInstruments);

            if (basketModel.gcPaymentInstrument.total > 0 && basketModel.totals) {
                var remainingAmount = (currentBasket.totalGrossPrice.value) - (basketModel.gcPaymentInstrument.total).toFixed(2);
                basketModel.totals.grandTotal = formatMoney(Money(remainingAmount, dw.system.Site.current.defaultCurrency));
                basketModel.orderIsPaid = !remainingAmount;
            }

            var orderIsPaid = basketModel.orderIsPaid ? basketModel.orderIsPaid : false;
            var orderTotal;
            if (currentBasket && currentBasket.totalGrossPrice) {
                orderTotal = currentBasket.totalGrossPrice;
            }
            var difference = orderTotal - basketModel.gcPaymentInstrument.total;
            viewData.orderIsPaid = orderIsPaid;
            if (viewData.order) {
                viewData.order.orderPartiallyPaidWithGC = (!orderIsPaid && difference > 0);
                var context = new HashMap();
                var object = { basketModel: basketModel };

                Object.keys(object).forEach(function (key) {
                    context.put(key, object[key]);
                });

                var template = new Template('checkout/billing/paymentOptions/gcAppliedTemplate');
                viewData.order.gcAppliedTemplate = template.render(context).text;
                // creating the applied gc template
                viewData.order.updateRenderedGcHtml =  renderTemplateHelper.getRenderedHtml({basketModel: basketModel}, 'checkout/billing/paymentOptions/updateRenderedGcHtml');

                if (viewData.order.orderIsPaid && !viewData.order.orderPartiallyPaidWithGC) {
                    viewData.order.GCPaymentMethodValue = dw.order.PaymentInstrument.METHOD_GIFT_CERTIFICATE;
                    viewData.order.GCPaymentMethodName = session.forms.billing.paymentMethod.htmlName;
                }
            }
        }
        // GC Changes Ends

        try {
            var form = server.forms.getForm('shipping');
            var addressFields = form.shippingAddress.addressFields;
            var shippingData = res.getViewData();
            if (shippingData.address && (!shippingData.fieldErrors || (shippingData.fieldErrors && shippingData.fieldErrors.length < 1))) {

                if (countries.indexOf(addressFields.country.value.toString().toUpperCase()) == -1) {
                    var countryPhoneCode = "";
                    //if country phone code exist then we are appending to existing phone
                    if (addressFields.countryPhoneNumCode.value != '' && addressFields.countryPhoneNumCode.value != null) {
                        countryPhoneCode = addressFields.countryPhoneNumCode.value;
                        countryPhoneCode = countryPhoneCode.toString().includes('+') ? countryPhoneCode : '+' + countryPhoneCode.toString().trim();
                    }
                    countryPhoneCode = '+' + countryPhoneCode.replace(/\D/g, '');
                    shippingData.address.countryPhoneNumCode = countryPhoneCode;
                    if (shippingData.order && shippingData.order.shipping && shippingData.order.shipping.length > 0 && addressFields.phone) {
                        shippingData.order.shipping[0].shippingAddress.countryPhoneNumCode = countryPhoneCode;
                        shippingData.order.shipping[0].shippingAddress.phone = addressFields.phone.value;
                    }
                }
                if (shippingData.order.billing && shippingData.order.billing.billingAddress.address && countries.indexOf(shippingData.order.billing.billingAddress.address.countryCode.value.toString().toUpperCase()) == -1) {
                    if (shippingData.order && shippingData.order.billing && shippingData.order.billing.billingAddress && shippingData.order.billing.billingAddress.address && !empty(shippingData.order.billing.billingAddress.address.countryPhoneNumCode) && shippingData.order.billing.billingAddress.address.countryPhoneNumCode.toString().includes('+')) {
                        countryPhoneCode = shippingData.order.billing.billingAddress.address.countryPhoneNumCode
                    }
                    countryPhoneCode = '+' + countryPhoneCode.replace(/\D/g, '')
                    if (shippingData.order && shippingData.order.billing && shippingData.order.billing.billingAddress && shippingData.order.billing.billingAddress.address) {
                        shippingData.order.billing.billingAddress.address.countryPhoneNumCode = countryPhoneCode;
                    }
                }
            }

          res.setViewData(shippingData);
        } catch (err) {
            res.setStatusCode(500);
            res.json({
                error: true,
                redirectUrl: URLUtils.url('Checkout-Begin').toString()
            });
            return;
        }
    });

    next();
});

/**
 * This function is used to update the gcPI and totals in basket and orderModel.
 */
function updateGcTransaction(currentBasket, res) {
    var Transaction = require('dw/system/Transaction');
    var Money = require('dw/value/Money');
    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
    var GiftCertificatePIModel = require('*/cartridge/models/giftCertificatePaymentInstrument');
    var formatMoney = require('dw/util/StringUtils').formatMoney;
    var viewData = res.getViewData();
    var orderTotal;

    if (currentBasket && currentBasket.totalGrossPrice) {
        orderTotal = currentBasket.totalGrossPrice;
    }

    // Recalculate the payments
    COHelpers.calculatePaymentTransaction(currentBasket);
    var order = viewData.order; // OrderModel

    // Update orderModel
    order.gcPaymentInstrument = new GiftCertificatePIModel(currentBasket.giftCertificatePaymentInstruments);

    if (order.gcPaymentInstrument.total > 0 && order.totals) {
        var remainingAmount = (currentBasket.totalGrossPrice.value) - (order.gcPaymentInstrument.total).toFixed(2);
        order.totals.grandTotal = formatMoney(Money(remainingAmount, dw.system.Site.current.defaultCurrency));
        order.orderIsPaid = !remainingAmount;
    }
    var orderIsPaid = viewData.order.orderIsPaid ? viewData.order.orderIsPaid : false;
    viewData.order.orderIsPaid = orderIsPaid;
    // Update Gc Payment Transaction
    var gcPITotal = viewData.order.gcPaymentInstrument.total;
    var gcPaymentInstruments = currentBasket.getGiftCertificatePaymentInstruments();
    var difference = new Money(0.0, currentBasket.currencyCode);
    if (gcPITotal && gcPaymentInstruments && gcPaymentInstruments.length > 0 ) {
        difference = ( orderTotal - gcPITotal).toFixed(2);
        var transactionAmount = gcPaymentInstruments[0].paymentTransaction.amount;
        Transaction.wrap(function () {
            gcPaymentInstruments[0].paymentTransaction.amount = new Money(transactionAmount - difference, currentBasket.currencyCode);
        });
    }

    viewData.order.orderPartiallyPaidWithGC = (!orderIsPaid && difference > 0);
}

/**
 * This route is extended to handle
 * 1.Gc Feature (checkout flow normally whenever user applies gift card and come back to shipping stage for changing shipping method)
 */
server.append('SelectShippingMethod', function (req, res, next) {
    var viewData = res.getViewData();
    var BasketMgr = require('dw/order/BasketMgr');
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
    var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');
    var currentBasket = BasketMgr.getCurrentBasket();

    var isGiftCertEnabled = corePreferences.getPreference('isGiftCertEnabled');
    if (isGiftCertEnabled && currentBasket.giftCertificatePaymentInstruments && currentBasket.giftCertificatePaymentInstruments.length > 0) {
        this.on('route:BeforeComplete', function (req, res) {
            updateGcTransaction(currentBasket, res)
        })
    }
    var currentCurrency = session.currency.currencyCode;
    viewData.storePickupID = storeHelpers.getStorePickupMethodID(currentCurrency);
    res.setViewData(viewData);
    next();
});

module.exports = server.exports();
