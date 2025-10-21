'use strict';

var Template = require('dw/util/Template');
var HashMap = require('dw/util/HashMap');
var ImageTransformation = require('*/cartridge/experience/utilities/ImageTransformation.js');
var PageRenderHelper = require('*/cartridge/experience/utilities/PageRenderHelper.js');
var URLUtils = require('dw/web/URLUtils');

/**
 * Render logic for the storefront banner layout
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commcerce Cloud Plattform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var content = context.content;
    
    model.primaryImage = content.primaryImage.file ? content.primaryImage.file : null;
    model.secondaryImage = content.secondaryImage.file ? content.secondaryImage.file : null;
    model.brandsLink = content.brandsLink ? content.brandsLink : null;
    model.alt = content.alt ? content.alt : null;

    return new Template('experience/components/commerce_assets/topBrands').render(model).text;
};