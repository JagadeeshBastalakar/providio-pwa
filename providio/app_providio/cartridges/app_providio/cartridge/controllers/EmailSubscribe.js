'use strict';

var server = require('server');
server.extend(module.superModule);

var recaptchaProtection = require('*/cartridge/scripts/recaptcha/middleware/recaptcha');

/**
 * This route is extended to handle:
 * google services : recaptcha feature
*/
server.prepend(
    'Subscribe',
    recaptchaProtection,
    function(req, res, next) {
        next();
    }
);

module.exports = server.exports();
