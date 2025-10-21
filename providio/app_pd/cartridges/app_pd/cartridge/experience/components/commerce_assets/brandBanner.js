'use strict';

var Template = require('dw/util/Template');
var HashMap = require('dw/util/HashMap');
var ImageTransformation = require('*/cartridge/experience/utilities/ImageTransformation.js');
var PageRenderHelper = require('*/cartridge/experience/utilities/PageRenderHelper.js');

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
    model.regions = PageRenderHelper.getRegionModelRegistry(context.component);
    model.bannerImage = content.bannerImage ? ImageTransformation.getScaledImage(content.bannerImage) : null;
    model.backgroundColor = content.backgroundColor ? content.backgroundColor : null;
    //  heading specification
    model.heading = content.heading;
    model.description = content.description ? content.description : null;
    model.align = content.align;
    model.textColor = content.textColor ? content.textColor : null;

    return new Template('experience/components/commerce_assets/brandBanner').render(model).text;
};