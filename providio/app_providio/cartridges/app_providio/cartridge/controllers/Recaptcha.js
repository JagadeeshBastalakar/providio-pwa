'use strict';

var server = require('server');

/**
* This Controller is used to render recaptcha template 
* @param {Object} req - local instance of request object
* @param {renders} - isml
*/
server.get('Include', function (req, res, next) {
    var Site = require('dw/system/Site');
    var reCaptchaEnabled = Site.getCurrent().getCustomPreferenceValue('reCaptchaEnabled');
    if (reCaptchaEnabled) {
        res.render('/recaptcha/recaptchaIncude');
        next();
    }
})

module.exports = server.exports();
