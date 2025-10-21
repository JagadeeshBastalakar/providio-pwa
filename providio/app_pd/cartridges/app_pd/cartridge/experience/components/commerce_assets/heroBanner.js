'use strict';

var Template = require('dw/util/Template');
var HashMap = require('dw/util/HashMap');
var PageRenderHelper = require('*/cartridge/experience/utilities/PageRenderHelper.js');
var URLUtils = require('dw/web/URLUtils');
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
    model.desktopCategoryImage = ImageTransformation.getScaledImage(content.desktopCategoryImage);
    if (content.mobileCategoryImage) {
        model.mobileCategoryImage = ImageTransformation.getScaledImage(content.mobileCategoryImage);
    }
    else {
        model.mobileCategoryImage = model.desktopCategoryImage;
    }
    model.backgroundGradient = content.backgroundGradient ? 'backgroundGradient' : null;
    model.hoverGradient = content.hoverGradient ? content.hoverGradient : null;
    model.imageBlockHeight = content.imageBlockHeight ? content.imageBlockHeight : null;
    model.desktopTextAlignment = content.desktopTextAlignment;
    model.mobileTextAlignment = content.mobileTextAlignment;
    model.subtitle = content.subtitle;
    model.title = content.title;
    model.title_font_Size = content.title_font_Size ? content.title_font_Size : null;
    model.description = content.description;
    model.buttonText = content.buttonText;
    model.buttonStyle = content.buttonStyle ? content.buttonStyle : null;
    model.categoryLink = content.categoryLink;
    model.buttonTextSecondary = content.buttonTextSecondary;
    model.buttonStyleSecondary = content.buttonStyleSecondary ? content.buttonStyleSecondary : null;
    model.categoryLinkSecondary = content.categoryLinkSecondary ? content.categoryLinkSecondary : null;
    model.isLazy = content.imageLazyload == 'Yes' ? "loading='lazy'" : '';
    
    return new Template('experience/components/commerce_assets/herobanner').render(model).text;
};
