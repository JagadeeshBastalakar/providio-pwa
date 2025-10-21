'use strict';

var Template = require('dw/util/Template');
var HashMap = require('dw/util/HashMap');
var ImageTransformation = require('*/cartridge/experience/utilities/ImageTransformation.js');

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

    model.correspondenceId = content.correspondenceId ? content.correspondenceId : null;
    model.blogTheme = content.blogTheme;

    model.mainBlogHeading = content.mainBlogHeading ? content.mainBlogHeading : null;
    model.mainLink = content.mainLink ? content.mainLink : null;
    model.mainText = content.mainText ? content.mainText : null;

    if (content.blog1Image) {
        model.blog1Image = {
            src: {
                mobile: ImageTransformation.url(content.blog1Image, { device: 'mobile' }),
                desktop: ImageTransformation.url(content.blog1Image, { device: 'desktop' })
            }
        };
    }
    model.blog1Heading = content.blog1Heading ? content.blog1Heading : null;
    model.blog1Description = content.blog1Description ? content.blog1Description : null;
    model.blog1Link = content.blog1Link ? content.blog1Link : null;
    model.blog1Text = content.blog1Text ? content.blog1Text : null;

    if (content.blog2Image) {
        model.blog2Image = {
            src: {
                mobile: ImageTransformation.url(content.blog2Image, { device: 'mobile' }),
                desktop: ImageTransformation.url(content.blog2Image, { device: 'desktop' })
            }
        };
    }
    model.blog2Heading = content.blog2Heading ? content.blog2Heading : null;
    model.blog2Description = content.blog2Description ? content.blog2Description : null;
    model.blog2Link = content.blog2Link ? content.blog2Link : null;
    model.blog2Text = content.blog2Text ? content.blog2Text : null;

    if (content.blog3Image) {
        model.blog3Image = {
            src: {
                mobile: ImageTransformation.url(content.blog3Image, { device: 'mobile' }),
                desktop: ImageTransformation.url(content.blog3Image, { device: 'desktop' })
            }
        };
    }
    model.blog3Heading = content.blog3Heading ? content.blog3Heading : null;
    model.blog3Description = content.blog3Description ? content.blog3Description : null;
    model.blog3Link = content.blog3Link ? content.blog3Link : null;
    model.blog3Text = content.blog3Text ? content.blog3Text : null;

    if (content.blog4Image) {
        model.blog4Image = {
            src: {
                mobile: ImageTransformation.url(content.blog4Image, { device: 'mobile' }),
                desktop: ImageTransformation.url(content.blog4Image, { device: 'desktop' })
            }
        };
    }
    model.blog4Heading = content.blog4Heading ? content.blog4Heading : null;
    model.blog4Description = content.blog4Description ? content.blog4Description : null;
    model.blog4Link = content.blog4Link ? content.blog4Link : null;
    model.blog4Text = content.blog4Text ? content.blog4Text : null;

    if (content.blog5Image) {
        model.blog5Image = {
            src: {
                mobile: ImageTransformation.url(content.blog5Image, { device: 'mobile' }),
                desktop: ImageTransformation.url(content.blog5Image, { device: 'desktop' })
            }
        };
    }
    model.blog5Heading = content.blog5Heading ? content.blog5Heading : null;
    model.blog5Description = content.blog5Description ? content.blog5Description : null;
    model.blog5Link = content.blog5Link ? content.blog5Link : null;
    model.blog5Text = content.blog5Text ? content.blog5Text : null;

    // Spacing specification
    model.topMargin = content.topMargin ? content.topMargin : null;
    model.bottomMargin = content.bottomMargin ? content.bottomMargin : null;
    model.topPadding = content.topPadding ? content.topPadding : null;
    model.bottomPadding = content.bottomPadding ? content.bottomPadding : null;

    return new Template('experience/components/commerce_assets/blog').render(model).text;
};
