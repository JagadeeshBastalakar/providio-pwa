'use strict';

var server = require('server');
server.extend(module.superModule);

server.prepend('Start', function (req, res, next) {
    var URLRedirectMgr = require('dw/web/URLRedirectMgr');
    if (require('dw/system/Site').getCurrent().getCustomPreferenceValue('paymentProvider') == 'stripe') {
        var stripeHelper = require('*/cartridge/scripts/stripe/helpers/stripeHelper');
        // apple pay domain verification
        if (stripeHelper.isStripeEnabled() && URLRedirectMgr.getRedirectOrigin() === '/.well-known/apple-developer-merchantid-domain-association') { // Intercept the incoming path request
            res.render('stripe/util/apple');
            this.emit('route:Complete', req, res);
            return;
        }
    }

    return next();
});

module.exports = server.exports();
