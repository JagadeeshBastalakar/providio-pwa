'use strict';

var Template = require('dw/util/Template');
var HashMap = require('dw/util/HashMap');
var ImageTransformation = require('*/cartridge/experience/utilities/ImageTransformation.js');
var PageRenderHelper = require('*/cartridge/experience/utilities/PageRenderHelper.js');

/**
 * Render logic for the storefront.2 Row x 1 Col (Mobile) 1 Row x 2 Col (Desktop) layout
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commcerce Cloud Plattform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var content = context.content;
    model.regions = PageRenderHelper.getRegionModelRegistry(context.component);
    model.backgroundColor = content.backgroundColor;
    //  heading specification
    model.title = content.title;
    model.description = content.description;
    model.image = ImageTransformation.getScaledImage(content.image);
    model.altText = content.altText ? content.altText : 'image';
    model.imageToRight = content.imageToRight;
    model.textColor = content.textColor;

    model.buttonText = content.buttonText ? content.buttonText : null;
    model.buttonSize = content.buttonSize;
    model.categoryLink = content.categoryLink;
    model.richText = content.richText ? content.richText.value : '';

    model.isLazy = content.imageLazyload == 'Yes' ? "loading='lazy'" : '';

    return new Template('experience/components/commerce_assets/imageAndTextWithoutOverlay').render(model).text;
};