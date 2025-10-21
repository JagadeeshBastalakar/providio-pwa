'use strict'

var page = module.superModule;
var server = require('server');

var csrfProtection = require('*/cartridge/scripts/middleware/csrf');
var middleware = require('*/cartridge/scripts/braintree/middleware');

server.extend(page);

server.append('Show',
    csrfProtection.generateToken,
    middleware.isBasketExist,
    function (req, res, next) {
        var { braintree } = res.getViewData();
        var { getDropInConfigs, isSavedPayPalPaymentMethodOnBraintree } = require('~/cartridge/scripts/dropIn/helper');
        var btDropInBusinessLogic = require('~/cartridge/scripts/braintree/braintreeDropInBusinessLogic');
        var braintreeConstants = require('*/cartridge/scripts/util/braintreeConstants');

        // Sets drop-in configs into braintree object
        braintree.dropinConfigs = getDropInConfigs(braintree, braintreeConstants.PAGE_FLOW_CART);
        braintree.dropinConfigs.isPaymentMethodRemovingAllowed = btDropInBusinessLogic.currentCustomerPaymentMethodRemovalVerification(req.currentCustomer.profile, braintreeConstants.PAYMENT_METHOD_CREDIT_CARD);

        return next();
})

server.extend(page);
server.append('MiniCartShow', 
    csrfProtection.generateToken,
    middleware.isBasketExist,
    middleware.isPayPalEnabledOnMiniCart,
    function (req, res, next) {
        var { braintree } = res.getViewData();
        var { getDropInConfigs, isSavedPayPalPaymentMethodOnBraintree } = require('~/cartridge/scripts/dropIn/helper');
        var btDropInBusinessLogic = require('~/cartridge/scripts/braintree/braintreeDropInBusinessLogic');
        var braintreeConstants = require('*/cartridge/scripts/util/braintreeConstants');

        if (braintree) {
            braintree.dropinConfigs = getDropInConfigs(braintree, braintreeConstants.PAGE_FLOW_MINICART);
            braintree.dropinConfigs.isPaymentMethodRemovingAllowed = btDropInBusinessLogic.currentCustomerPaymentMethodRemovalVerification(req.currentCustomer.profile, braintreeConstants.PAYMENT_METHOD_CREDIT_CARD);
        }

        return next();
})

module.exports = server.exports();