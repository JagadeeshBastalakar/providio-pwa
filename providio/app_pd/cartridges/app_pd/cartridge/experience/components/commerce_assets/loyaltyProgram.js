'use strict';

var Template = require('dw/util/Template');
var HashMap = require('dw/util/HashMap');
var ImageTransformation = require('*/cartridge/experience/utilities/ImageTransformation.js');
var Helper = require('../../utils/pd-helpers.js');

/**
 * Render logic for the storefront.MainBanner component
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commcerce Cloud Plattform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var content = context.content;

    if (content.imageDesktop) {
        model.imageDesktop = {
            src: {
                mobile: ImageTransformation.url(content.imageDesktop, { device: 'mobile' }),
                desktop: ImageTransformation.url(content.imageDesktop, { device: 'desktop' })
            },
            focalPointX: (content.imageDesktop.focalPoint.x * 100) + '%',
            focalPointY: (content.imageDesktop.focalPoint.y * 100) + '%'
        };
    }

    model.corrspondanceId = content.corrspondanceId ? content.corrspondanceId.replace(/[^a-z0-9\s]/gi, '').replace(/[_\s]/g, '').toLowerCase() : null;
    model.imageConfiguration = content.imageConfiguration;
    model.backgroundColor = content.backgroundColor;
    model.showFullWidthArtical = content.showFullWidthArtical ? content.showFullWidthArtical : null;
    model.specialMessage = content.specialMessage ? content.specialMessage : null;
    model.textHeading = content.textHeading;
    model.textParagraph = content.textParagraph;
    model.imageAltTag = content.imageAltTag;

    // Spacing specification
    model.topMargin = content.topMargin ? content.topMargin : null;
    model.bottomMargin = content.bottomMargin ? content.bottomMargin : null;
    model.topPadding = content.topPadding ? content.topPadding : null;
    model.bottomPadding = content.bottomPadding ? content.bottomPadding : null;

    //  Button 1 specification
    model.buttonlink = content.buttonlink ? content.buttonlink : null;
    model.buttontext = content.buttontext ? content.buttontext : null;
    model.buttontype = Helper.buttonTypeClass(content.buttontype);

    return new Template('experience/components/commerce_assets/loyaltyProgram').render(model).text;
};
