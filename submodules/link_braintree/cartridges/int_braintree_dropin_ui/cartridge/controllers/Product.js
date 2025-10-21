'use strict'

var page = module.superModule;
var server = require('server');

var csrfProtection = require('*/cartridge/scripts/middleware/csrf');
var middleware = require('*/cartridge/scripts/braintree/middleware');

server.extend(page);
server.append('Show', 
    csrfProtection.generateToken,
    middleware.isPayPalEnabledOnPdp,
    middleware.isSetProductType,
    function(req, res, next) {
        var { braintree } = res.getViewData();
        var { getProductPageDropinConfigs, isSavedPayPalPaymentMethodOnBraintree } = require('~/cartridge/scripts/dropIn/helper');
        var btDropInBusinessLogic = require('~/cartridge/scripts/braintree/braintreeDropInBusinessLogic');
        var braintreeConstants = require('*/cartridge/scripts/util/braintreeConstants');

        // Sets drop-in configs into braintree object
        braintree.dropinConfigs = getProductPageDropinConfigs(braintree, braintreeConstants.PAGE_FLOW_PDP);
        braintree.dropinConfigs.isPaymentMethodRemovingAllowed = btDropInBusinessLogic.currentCustomerPaymentMethodRemovalVerification(req.currentCustomer.profile, braintreeConstants.PAYMENT_METHOD_CREDIT_CARD);

        return next();
    }
)

module.exports = server.exports();