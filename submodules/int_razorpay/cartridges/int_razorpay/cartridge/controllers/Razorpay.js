'use strict';

var server = require('server');

/**
 * This route is used to create the order at razorpay
 * Razorpay feature
*/
server.post('CreateOrder', server.middleware.https, function (req, res, next) {
    var PaymentManager = require('dw/order/PaymentMgr');
    var razorpayHelper = require('*/cartridge/scripts/helpers/razorpayHelper');
    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');

    var viewData ={};
    var paymentForm = server.forms.getForm('billing');
    var billingFormErrors = COHelpers.validateBillingForm(paymentForm.addressFields);
    var contactInfoFormErrors = COHelpers.validateFields(paymentForm.contactInfoFields);

    var formFieldErrors = [];
    if (Object.keys(billingFormErrors).length) {
        formFieldErrors.push(billingFormErrors);
    } else {
        viewData.address = {
            firstName: { value: paymentForm.addressFields.firstName.value },
            lastName: { value: paymentForm.addressFields.lastName.value },
            address1: { value: paymentForm.addressFields.address1.value },
            address2: { value: paymentForm.addressFields.address2.value },
            city: { value: paymentForm.addressFields.city.value },
            postalCode: { value: paymentForm.addressFields.postalCode.value },
            countryCode: { value: paymentForm.addressFields.country.value }
        };

        if (Object.prototype.hasOwnProperty.call(paymentForm.addressFields, 'states')) {
            viewData.address.stateCode = { value: paymentForm.addressFields.states.stateCode.value };
        }
    }

    if (Object.keys(contactInfoFormErrors).length) {
        formFieldErrors.push(contactInfoFormErrors);
    } else {
        viewData.phone = { value: paymentForm.contactInfoFields.phone.value };
    }

    var paymentMethodIdValue = paymentForm.paymentMethod.value;
    if (!PaymentManager.getPaymentMethod(paymentMethodIdValue).paymentProcessor) {
        throw new Error(Resource.msg(
            'error.payment.processor.missing',
            'checkout',
            null
        ));
    }

    if(paymentMethodIdValue) {
        viewData.paymentMethod = {
            value: paymentForm.paymentMethod.value,
            htmlName: paymentForm.paymentMethod.value
        };
    }

    if (formFieldErrors.length) {
        // respond with form data and errors
        res.json({
            form: paymentForm,
            fieldErrors: formFieldErrors,
            error: true
        });
        return next();
    }

    res.setViewData(viewData);

    this.on('route:BeforeComplete', function (req, res) {
        var Site = require('dw/system/Site');
        var Resource = require('dw/web/Resource');
        var BasketMgr = require('dw/order/BasketMgr');
        var HookMgr = require('dw/system/HookMgr');
        var PaymentMgr = require('dw/order/PaymentMgr');
        var Transaction = require('dw/system/Transaction');
        var OrderModel = require('*/cartridge/models/order');
        var URLUtils = require('dw/web/URLUtils');
        var Locale = require('dw/util/Locale');
        var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
        var hooksHelper = require('*/cartridge/scripts/helpers/hooks');
        var validationHelpers = require('*/cartridge/scripts/helpers/basketValidationHelpers');
        var navigatePlaceOrderUrl = URLUtils.url('CheckoutServices-PlaceOrder').toString()

        var razorpayKeyId = Site.getCurrent().getCustomPreferenceValue('razorpayKeyId');
        var razorpayCurrency = Site.getCurrent().getCustomPreferenceValue('razorpayCurrency');
        var companyName = Site.getCurrent().getCustomPreferenceValue('companyName');
        var razorpayDescription = Site.getCurrent().getCustomPreferenceValue('razorpayDescription');
        var razorpayTheme = Site.getCurrent().getCustomPreferenceValue('razorpayTheme');


        var result;
        var currentBasket = BasketMgr.getCurrentBasket();
        var billingData = res.getViewData();
        var paymentForm = server.forms.getForm('billing');
        var paymentMethodID = billingData.paymentMethod.value;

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

        var validatedProducts = validationHelpers.validateProducts(currentBasket);
        if (validatedProducts.error) {
            res.json({
                error: true,
                cartError: true,
                fieldErrors: [],
                serverErrors: [],
                redirectUrl: URLUtils.url('Cart-Show').toString()
            });
            return;
        }

        var billingAddress = currentBasket.billingAddress;

        Transaction.wrap(function () {
            if (!billingAddress) {
                billingAddress = currentBasket.createBillingAddress();
            }

            billingAddress.setFirstName(billingData.address.firstName.value);
            billingAddress.setLastName(billingData.address.lastName.value);
            billingAddress.setAddress1(billingData.address.address1.value);
            billingAddress.setAddress2(billingData.address.address2.value);
            billingAddress.setCity(billingData.address.city.value);
            billingAddress.setPostalCode(billingData.address.postalCode.value);
            if (Object.prototype.hasOwnProperty.call(billingData.address, 'stateCode')) {
                billingAddress.setStateCode(billingData.address.stateCode.value);
            }
            billingAddress.setCountryCode(billingData.address.countryCode.value);
            billingAddress.setPhone(billingData.phone.value);
        });

        var processor = PaymentMgr.getPaymentMethod(paymentMethodID).getPaymentProcessor();

        if (!processor) {
            throw new Error(Resource.msg(
                'error.payment.processor.missing',
                'checkout',
                null
            ));
        }

        if (HookMgr.hasHook('app.payment.processor.' + processor.ID.toLowerCase())) {
            result = HookMgr.callHook(
                'app.payment.processor.' + processor.ID.toLowerCase(),
                'Handle',
                currentBasket,
                paymentMethodID,
                req
            );
        } else {
            result = HookMgr.callHook('app.payment.processor.default', 'Handle');
        }

        if (result.error) {
            res.json({
                form: paymentForm,
                fieldErrors: result.fieldErrors,
                serverErrors: result.serverErrors,
                error: true
            });
            return;
        }

        // Calculate the basket
        Transaction.wrap(function () {
            basketCalculationHelpers.calculateTotals(currentBasket);
        });

        // Re-calculate the payments.
        var calculatedPaymentTransaction = COHelpers.calculatePaymentTransaction(
            currentBasket
        );

        if (calculatedPaymentTransaction.error) {
            res.json({
                form: paymentForm,
                fieldErrors: [],
                serverErrors: [Resource.msg('error.technical', 'checkout', null)],
                error: true
            });
            return;
        }

        var usingMultiShipping = req.session.privacyCache.get('usingMultiShipping');
        if (usingMultiShipping === true && currentBasket.shipments.length < 2) {
            req.session.privacyCache.set('usingMultiShipping', false);
            usingMultiShipping = false;
        }

        hooksHelper('app.customer.subscription', 'subscribeTo', [paymentForm.subscribe.checked, currentBasket.customerEmail], function () {});

        var currentLocale = Locale.getLocale(req.locale.id);

        var basketModel = new OrderModel(
            currentBasket,
            { usingMultiShipping: usingMultiShipping, countryCode: currentLocale.country, containerView: 'basket' }
        );

        var razorpayOrderResult = razorpayHelper.createRazorpayOrder(currentBasket);

        if (!razorpayOrderResult || !razorpayOrderResult.id) {
            res.json({
                error: true,
                serverErrors: ['Failed to create Razorpay order']
            });
            return;
        }

        var razorpayOptions = {
            key: razorpayKeyId,
            amount: '00000',
            currency: razorpayCurrency,
            order_id: razorpayOrderResult.id,
            name: companyName,
            description: razorpayDescription,
            prefill: {
                name: currentBasket.customerName || currentBasket.billingAddress.fullName,
                email: currentBasket.customerEmail,
                contact: currentBasket.billingAddress.phone.replace(/\D/g, '')
            },
            theme: {
                color: razorpayTheme
            }
        };

        res.json({
            razorpayOptions: razorpayOptions,
            navigatePlaceOrderUrl: navigatePlaceOrderUrl,
            redirectUrl: URLUtils.url('Checkout-Begin').toString(),
            error: false
        });

    })

    return next();
});

module.exports = server.exports();