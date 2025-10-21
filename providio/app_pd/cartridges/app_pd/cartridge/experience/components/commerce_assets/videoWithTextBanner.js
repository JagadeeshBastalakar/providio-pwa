'use strict';

var Template = require('dw/util/Template');
var HashMap = require('dw/util/HashMap');
var PageRenderHelper = require('*/cartridge/experience/utilities/PageRenderHelper.js');
// var URLUtils = require('dw/web/URLUtils');
var ImageTransformation = require('*/cartridge/experience/utilities/ImageTransformation.js');
/**
 * Render logic for the banner carousel slide  component.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commcerce Cloud Plattform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var content = context.content;

    model.regions = PageRenderHelper.getRegionModelRegistry(context.component);
    
    model.videoUrl = content.videoUrl ? content.videoUrl : null;
    
    if (content.image) {
        model.image = ImageTransformation.getScaledImage(content.image);
    }
    
    model.imageAltText = content.imageAltText ? content.imageAltText : null;
    model.imageLink = content.imageLink ? content.imageLink : null;

    model.backgroundColor = content.backgroundColor ? content.backgroundColor : null; 
    model.textColor = content.textColor ? content.textColor : null;
    model.heading = content.heading ? content.heading : null;
    model.subHeading = content.subHeading ? content.subHeading : null;
    model.buttonText = content.buttonText ? content.buttonText : null;
    model.buttonUrl = content.buttonUrl ? content.buttonUrl : null;


    return new Template('experience/components/commerce_assets/videoWithTextBanner').render(model).text;
};
