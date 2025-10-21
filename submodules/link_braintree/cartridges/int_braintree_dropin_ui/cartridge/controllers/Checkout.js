/* eslint-disable no-shadow */
'use strict';

var page = module.superModule;
var server = require('server');

var middleware = require('*/cartridge/scripts/braintree/middleware');

var prefs = require('*/cartridge/config/braintreePreferences');

server.extend(page);

server.append('Begin',
    middleware.isBasketExist,
    function (req, res, next) {
        var { braintree } = res.getViewData();
        var { getDropInConfigs } = require('~/cartridge/scripts/dropIn/helper');
        var braintreeConstants = require('*/cartridge/scripts/util/braintreeConstants');
        var btDropInBusinessLogic = require('~/cartridge/scripts/braintree/braintreeDropInBusinessLogic');
        // Sets drop-in configs into braintree object
        braintree.dropinConfigs = getDropInConfigs(braintree, braintreeConstants.PAGE_FLOW_CHECKOUT);
        braintree.dropinConfigs.isPaymentMethodRemovingAllowed = btDropInBusinessLogic.currentCustomerPaymentMethodRemovalVerification(req.currentCustomer.profile, braintreeConstants.PAYMENT_METHOD_CREDIT_CARD);

        return next();
});

module.exports = server.exports();
