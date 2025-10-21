'use strict';

var HashMap = require('dw/util/HashMap');

/**
 * Render logic for the product detail page.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commcerce Cloud Plattform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var content = context.content;

    model.action = 'Product-Show';
    if (content.product) {
        model.productID = content.product.ID;
        model.queryString = 'pid=' + content.product.ID;
    }
    return module.superModule.render(context, model);
};
