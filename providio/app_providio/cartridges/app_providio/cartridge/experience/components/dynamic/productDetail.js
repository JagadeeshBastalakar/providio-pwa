'use strict';

var HashMap = require('dw/util/HashMap');
var Site = require('dw/system/Site');

/**
 * Render logic for the storefront.popularCategories.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commcerce Cloud Plattform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();

    if (Site.getCurrent().getCustomPreferenceValue('paymentProvider') == 'adyen' && Site.getCurrent().getCustomPreferenceValue('enableGooglePayButton')) {
        var gpayHelpers = require('*/cartridge/scripts/helpers/gpayHelpers');
        model.googlePaymentsConfig = JSON.stringify(gpayHelpers.getGooglePaymentsClient());
    }
    return module.superModule.render(context, model);
};
