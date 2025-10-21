'use strict';

/**
 * Middleware to validate Google recaptcha response
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 * @param {Function} next - Next call in the middleware chain
 * @returns {Function} next - Next call in the middleware chain
 */
module.exports = function (req, res, next) {
    var recaptcha = require('*/cartridge/models/recaptcha');
    var Site = require('dw/system/Site');
    var URLUtils = require('dw/web/URLUtils');

    if (recaptcha.isEnabled()) {
        var captchaActions = Site.getCurrent().getCustomPreferenceValue('captchaActions');
        var formAction = req.form['g-recaptcha-action'];
        if (captchaActions.indexOf(formAction) > -1) {
            var logger = recaptcha.getLogger();
            var token = req.form['g-recaptcha-response'];
            var remoteip = req.httpHeaders['x-is-remote_addr'];

            try {
                var response = recaptcha.validate(token, remoteip);

                if (!response.isOk()) {
                    throw new Error('The call to the GoogleCaptcha service failed with the error message: ' + response.getErrorMessage());
                }

                var responseData = response.object;

                if (!responseData.success) {
                    logger.error('The request did not contain a valid reCAPTCHA token. Error codes: ' + responseData['error-codes']);
                    res.redirect(URLUtils.url('Error-Start'));
                }

                // req.form['g-recaptcha-action'] is also available to dynamically weigh the score based on the current action
                if (responseData.score < recaptcha.getBotScoreThreshold()) {
                    logger.warn('User interaction was prevented. The current request score of ' + responseData.score + ' was below the bot score threshold of ' + recaptcha.getBotScoreThreshold());
                    res.redirect(URLUtils.url('Error-Start'));
                }
            } catch (e) {
                // if the service is unavailable, do not prevent user interaction
                logger.error(e);
                return next();
            }
        }
    }

    return next();
};
