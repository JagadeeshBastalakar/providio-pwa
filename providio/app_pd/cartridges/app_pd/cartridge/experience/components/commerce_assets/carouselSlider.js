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

    if (content.carouselImageD) {
        model.carouselImageD = {
            src: {
                mobile: ImageTransformation.url(content.carouselImageD, { device: 'mobile' }),
                desktop: ImageTransformation.url(content.carouselImageD, { device: 'desktop' })
            },
            focalPointX: (content.carouselImageD.focalPoint.x * 100) + '%',
            focalPointY: (content.carouselImageD.focalPoint.y * 100) + '%'
        };
    }
    model.imageAltText = content.imageAltText;
    model.pinLocation = content.pinLocation ? content.pinLocation : null;
    model.colorTheme = content.colorTheme;
    model.optionalText = content.optionalText ? content.optionalText : null;
    model.heading = content.headingText;
    model.subHeadingText = content.subHeadingText ? content.subHeadingText : null;

    model.showButton = content.showButton;

    model.overlayPosition = content.overlayPosition;

    //  Button 1 specification
    model.button1link = content.button1link ? content.button1link : null;
    model.button1text = content.button1text ? content.button1text : null;
    model.button1type = Helper.buttonTypeClass(content.button1type);

     //  Button 2 specification
    model.button2link = content.button2link ? content.button2link : null;
    model.button2text = content.button2text ? content.button2text : null;
    model.button2type = Helper.buttonTypeClass(content.button2type);

    return new Template('experience/components/commerce_assets/carouselSlider').render(model).text;
};
