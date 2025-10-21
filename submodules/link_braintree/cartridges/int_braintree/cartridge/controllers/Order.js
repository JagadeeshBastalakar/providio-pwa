'use strict';

var page = module.superModule;
var server = require('server');

var {
    getActiveLocalPaymentMethod,
    getGooglepayCardDescriprionFromOrder
} = require('~/cartridge/scripts/braintree/helpers/paymentHelper');

var {
    formatCustomerName
} = require('~/cartridge/scripts/braintree/helpers/customerHelper');

var btBusinessLogic = require('~/cartridge/scripts/braintree/braintreeAPI/braintreeBusinessLogic');

server.extend(page);

server.append('Confirm', function (req, res, next) {
    var OrderMgr = require('dw/order/OrderMgr');
    var order = OrderMgr.getOrder(req.form.orderID, req.form.orderToken);
    var viewData = res.getViewData();

    formatCustomerName(viewData.order.shipping);

    res.setViewData({
        braintree: {
            summaryEmail: null,
            currency: order.getCurrencyCode(),
            lpmActivePaymentMethod: getActiveLocalPaymentMethod(order),
            googlepayCardDescription: getGooglepayCardDescriprionFromOrder(order)
        }
    });
    next();
});

server.append('Details', function (req, res, next) {
    res.setViewData({
        braintree: {
            summaryEmail: null
        }
    });
    next();
});

server.append('CreateAccount', function (req, res, next) {
    this.on('route:BeforeComplete', function () { // eslint-disable-line no-shadow
        if (customer.authenticated) {
            btBusinessLogic.createCustomerOnBraintreeSide();
        }
    });

    next();
});

module.exports = server.exports();
