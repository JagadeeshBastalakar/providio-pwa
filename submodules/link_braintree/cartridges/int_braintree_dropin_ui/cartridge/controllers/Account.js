'use strict'

var server = require('server');

var page = module.superModule;

server.extend(page);

server.append('Show', function (req, res, next) {
    var { braintree } = res.getViewData();
    var { getAccountDropInConfigs } = require('~/cartridge/scripts/dropIn/helper');
    var braintreeConstants = require('*/cartridge/scripts/util/braintreeConstants');
    var btDropInBusinessLogic = require('~/cartridge/scripts/braintree/braintreeDropInBusinessLogic');
    braintree.dropinConfigs = getAccountDropInConfigs(braintree, braintreeConstants.PAGE_FLOW_ACCOUNT);
    braintree.dropinConfigs.isPaymentMethodRemovingAllowed = btDropInBusinessLogic.currentCustomerPaymentMethodRemovalVerification(req.currentCustomer.profile, braintreeConstants.PAYMENT_METHOD_CREDIT_CARD);

    return next();
})

module.exports = server.exports();