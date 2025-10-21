'use strict';

var Template = require('dw/util/Template');
var HashMap = require('dw/util/HashMap');
var URLUtils = require('dw/web/URLUtils');
var ImageTransformation = require('*/cartridge/experience/utilities/ImageTransformation.js');

/**
 * Render logic for the assets.categorytile.
 */
module.exports.render = function (context) {
    var model = new HashMap();
    var content = context.content;

    model.imageLink = content.imageLink ? content.imageLink : '#';
    model.text_headline = content.text_headline ? content.text_headline : null ;
    model.text_description = content.text_description ? content.text_description : null ;
    model.imagetext_container= content.imagetext_container;
    model.padding_value= content.padding_value ? content.padding_value : '';
    model.image = ImageTransformation.getScaledImage(content.image);

    model.isLazy = content.imageLazyload == 'Yes' ? "loading='lazy'" : '';

    return new Template('experience/components/assets/imageTile').render(model).text;
};
