'use strict';

var server = require('server');

var csrfProtection = require('*/cartridge/scripts/middleware/csrf');
var pageMetaData = require('*/cartridge/scripts/middleware/pageMetaData');

/**
 * Renders form for adding gift certificate
 * @param {middleware} - csrfProtection.generateToken
 */
server.get('Purchase', csrfProtection.generateToken, function (req, res, next) {
    var Resource = require('dw/web/Resource');
    var URLUtils = require('dw/web/URLUtils');
    var Site = require('dw/system/Site');
    var giftCertHelper = require('*/cartridge/scripts/helpers/giftCertHelpers');
    var pageMetaHelper = require('*/cartridge/scripts/helpers/pageMetaHelper');

    // set pageMetaTags
    pageMetaHelper.setPageMetaTags(req.pageMetaData, Site.current);

    var giftCertForm = server.forms.getForm('giftcert');
    giftCertForm.clear();

    var breadcrumbs = [{
            htmlValue: Resource.msg('global.home', 'common', null),
            url: URLUtils.home().toString()
        },
        {
            htmlValue: Resource.msg('global.giftcards', 'common', null),
            url: URLUtils.url('GiftCert-Purchase')
        }
    ];

    var actionUrl = URLUtils.https('GiftCert-AddToBasket');
    var template = 'checkout/giftcert/giftcertpurchase';

    if (req.querystring.page == 'pdpages') {
        template = 'checkout/giftcert/pdgiftcertpurchase'
    }
    var responseObj = {
        giftCertForm: giftCertForm,
        actionUrl: actionUrl,
        breadcrumbs: breadcrumbs
    };
    responseObj.action = res.viewData.action;
    var giftCertProperties = giftCertHelper.getProperties();
    responseObj.breadcrumbs = giftCertProperties.breadcrumbs;
    responseObj.amountArray = giftCertProperties.amountArray;
    responseObj.gcImagesURL = giftCertProperties.gcImagesURL;
    if (customer.registered && customer.authenticated) {
        var customerProfile = customer.getProfile() || null;
        responseObj.giftCertForm.purchase.from.htmlValue = !empty(customerProfile) ? customerProfile.firstName + ' ' + customerProfile.lastName : '';
    }
    res.render(template, responseObj);

    next();
}, pageMetaData.computedPageMetaData);

/**
 * Adds a gift certificate in basket
 * @param {middleware} - server.middleware.https
 * @param {middleware} - csrfProtection.generateToken
 * @param {middleware} - validateAjaxRequest
 */
server.post('AddToBasket', csrfProtection.generateToken, csrfProtection.validateAjaxRequest, server.middleware.https, function (req, res, next) {
    var Resource = require('dw/web/Resource');
    var BasketMgr = require('dw/order/BasketMgr');
    var URLUtils = require('dw/web/URLUtils');
    var Transaction = require('dw/system/Transaction');
    var formErrors = require('*/cartridge/scripts/formErrors');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var ProductLineItemsModel = require('*/cartridge/models/productLineItems');
    var CartModel = require('*/cartridge/models/cart');
    var giftCertHelper = require('*/cartridge/scripts/helpers/giftCertHelpers');

    var giftCertForm = giftCertHelper.processAddToBasket(server.forms.getForm('giftcert'));
    if (giftCertForm.valid) {
        var currentBasket = BasketMgr.getCurrentOrNewBasket();
        var giftCertificateLineItem = giftCertHelper.createGiftCert(currentBasket, giftCertForm.purchase);

        if (empty(giftCertificateLineItem)) {
            res.setStatusCode(500);
            res.json({
                success: false,
                errorMessage: Resource.msg('giftcert.server.error', 'forms', null)
            });

            return next();
        }

        Transaction.wrap(function() {
            basketCalculationHelpers.calculateTotals(currentBasket);
        });

        var quantityTotal = ProductLineItemsModel.getTotalQuantity(currentBasket.productLineItems);

        if (currentBasket.getGiftCertificateLineItems().size() > 0) {
            quantityTotal += currentBasket.getGiftCertificateLineItems().size()
        }
        var basketModel = new CartModel(currentBasket);

        var customerFullName = '';
        if (customer.registered && customer.authenticated && customer.getProfile()) {
            customerFullName = customer.getProfile().firstName + ' ' + customer.getProfile().lastName;
        }

        if (currentBasket && currentBasket.getGiftCertificatePaymentInstruments() && currentBasket.getGiftCertificatePaymentInstruments().length > 0) {
            var collections = require('*/cartridge/scripts/util/collections');
            var paymentInstruments = currentBasket.getPaymentInstruments();
            collections.forEach(paymentInstruments, function (paymentInstrument) {
                Transaction.wrap(function () {
                    currentBasket.removePaymentInstrument(paymentInstrument);
                });
            });
        }

        res.json({
            success: true,
            redirectUrl: URLUtils.https('Cart-Show').toString(),
            quantityTotal: quantityTotal,
            minicartCountOfItems: Resource.msgf('minicart.count', 'common', null, quantityTotal),
            message: Resource.msg('giftcert.add.success', 'giftcert', null),
            basket: basketModel,
            customerFullName: customerFullName
        });
    } else {
        res.json({
            fields: formErrors.getFormErrors(giftCertForm)
        });
    }

    return next();
});

/**
 * Updates a gift certificate in basket
 */
server.post('Update', server.middleware.https, function (req, res, next) {
    var BasketMgr = require('dw/order/BasketMgr');
    var URLUtils = require('dw/web/URLUtils');
    var Transaction = require('dw/system/Transaction');
    var formErrors = require('*/cartridge/scripts/formErrors');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var giftCertHelper = require('*/cartridge/scripts/helpers/giftCertHelpers');

    var giftCertForm = giftCertHelper.processAddToBasket(server.forms.getForm('giftcert'));
    if (giftCertForm.valid) {
        var currentBasket = BasketMgr.getCurrentOrNewBasket();
        var giftCertificateLineItem = giftCertHelper.updateGiftCert(currentBasket);

        if (empty(giftCertificateLineItem)) {
            var Resource = require('dw/web/Resource');
            res.setStatusCode(500);
            res.json({
                success: false,
                errorMessage: Resource.msg('giftcert.server.update.error', 'forms', null)
            });

            return next();
        }

        Transaction.wrap(function() {
            basketCalculationHelpers.calculateTotals(currentBasket);
        });

        res.json({
            success: true,
            redirectUrl: URLUtils.https('Cart-Show').toString()
        });

    } else {
        res.json({
            fields: formErrors.getFormErrors(giftCertForm)
        });
    }

    return next();
});

/**
 * Removes the gift certificate from the basket
 */
server.get('RemoveGiftCertLineItem', server.middleware.https, function (req, res, next) {
    var Resource = require('dw/web/Resource');
    var BasketMgr = require('dw/order/BasketMgr');
    var Transaction = require('dw/system/Transaction');
    var CartModel = require('*/cartridge/models/cart');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var giftCertHelper = require('*/cartridge/scripts/helpers/giftCertHelpers');

    var giftCertificateLineItemUUID = req.querystring.uuid;
    var giftCertificateLineItem = null;
    var currentBasket = BasketMgr.getCurrentOrNewBasket();
    var giftCertificateLineItems = currentBasket.getGiftCertificateLineItems();
    if (giftCertificateLineItems.length > 0 && !empty(giftCertificateLineItemUUID)) {
        giftCertificateLineItem = giftCertHelper.getGiftCertificateLineItemByUUID(giftCertificateLineItems, giftCertificateLineItemUUID);
    }

    var giftItemDeleted = false;
    if (!empty(giftCertificateLineItem)) {
        Transaction.wrap(function () {
            currentBasket.removeGiftCertificateLineItem(giftCertificateLineItem);
            basketCalculationHelpers.calculateTotals(currentBasket);
            giftItemDeleted = true;
        });
    }

    if (giftItemDeleted) {
        var basketModel = new CartModel(currentBasket);
        var basketModelPlus = {
            basket: basketModel,
            giftLineItemAvailable: giftCertificateLineItems.length > 1 ? true : false,
            productRemoveMsg: Resource.msg('cart.giftCertificate.removed', 'checkout', null)
        };
        res.json(basketModelPlus);
    } else {
        res.setStatusCode(500);
        res.json({ errorMessage: Resource.msg('error.cannot.remove.product', 'cart', null) });
    }

    return next();
});

/**
 * Rednerd the gift certificate form to edit an existing added certificate
 */
server.get('CheckBalance', server.middleware.https, function (req, res, next) {
    var formErrors = require('*/cartridge/scripts/formErrors');
    var giftCertHelper = require('*/cartridge/scripts/helpers/giftCertHelpers');

    var giftCertForm = giftCertHelper.processCheckBalance(server.forms.getForm('giftcert'));
    if (giftCertForm.valid) {
        var GiftCertificateMgr = require('dw/order/GiftCertificateMgr');
        var Resource = require('dw/web/Resource');
        var formatMoney = require('dw/util/StringUtils').formatMoney;
        var giftCertCode = giftCertForm.balance.giftCertID.value;

        // fetch the gift certificate
        var giftCertificate = GiftCertificateMgr.getGiftCertificateByCode(giftCertCode);

        if (giftCertificate && giftCertificate.isEnabled()) {
            res.json({
                success: true,
                giftCertificate: {
                    ID: giftCertificate.getGiftCertificateCode(),
                    balance: Resource.msgf('billing.giftcertbalance','giftcert', null, formatMoney(giftCertificate.getBalance()))
                }
            });
        } else {
            res.setStatusCode(500);
            res.json({
                error: Resource.msg('billing.giftcertinvalid', 'giftcert', null)
            });
        }
    } else {
        res.json({
            fields: formErrors.getFormErrors(giftCertForm)
        });
    }

    return next();
});

/**
 * Appends updated payment request options to the given response.
 * @param {Object} req - The request object for the current controller request
 * @param {Object} res - The response object for the current controller request
 * @param {Function} next - Executes the next step in the controller chain
 */
if(require('dw/system/Site').getCurrent().getCustomPreferenceValue('paymentProvider') == 'salesforce') {
    server.append('RemoveGiftCertLineItem', function (req, res, next) {
        var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
        var configurationHelper = require('*/cartridge/scripts/configurationHelper');
        var SalesforcePaymentRequest = require('dw/extensions/payments/SalesforcePaymentRequest');

        configurationHelper.appendConfiguration(res);
        var viewData = res.getViewData();

        if (viewData.commercePaymentsConfiguration.expressCheckoutEnabled ||
            viewData.commercePaymentsConfiguration.multiStepCheckoutEnabled) {
            viewData.paymentRequestOptions = SalesforcePaymentRequest.format(COHelpers.calculatePayNowOptions());
            viewData.paymentRequestAmount = {
                amount: viewData.paymentRequestOptions.total.amount,
                paypalAmount: COHelpers.calculatePayPalAmount(viewData.paymentRequestOptions)
            };
        }

        res.setViewData(viewData);
        next();

    } );
};

module.exports = server.exports();
