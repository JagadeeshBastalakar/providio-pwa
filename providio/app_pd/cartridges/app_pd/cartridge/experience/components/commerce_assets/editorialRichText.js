'use strict';
/* global response */

var Template = require('dw/util/Template');
var HashMap = require('dw/util/HashMap');

/**
 * Render logic for the storefront.editorialRichText component
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var content = context.content;
    var editorClassNames = '';

    if (content.richText) {
        model.richText = content.richText.value;
    }

    // Text color
    model.color = content.color ? 'color:' + content.color.value : '';
    model.bgcolor = content.bgcolor ? 'background-color:' + content.bgcolor.value : '';

    model.anchorLink = content.anchorLink ? content.anchorLink : '';
    model.anchorTitle = content.anchorTitle ? content.anchorTitle : '';
    model.icon = content.icon ? content.icon : '';

    model.target = content.target ? content.target : '';

    // Text alignment
    editorClassNames += content.contentPosition ? content.contentPosition : '';

    //Text margin and padding
    editorClassNames += content.contentMargin ? ' ' + content.contentMargin : '';
    editorClassNames += content.contentPadding ? ' ' + content.contentPadding : '';

    //Text sizes
    editorClassNames += content.textSizeDefault ? ' font-size-' + content.textSizeDefault : '';
    editorClassNames += content.textSizeTablet ? ' font-size-md-' + content.textSizeTablet : '';
    editorClassNames += content.textSizeDesktop ? ' font-size-lg-' + content.textSizeDesktop : '';

    //font
    editorClassNames += ' ' + content.fontFamily;
    editorClassNames += ' font-weight-' + content.fontWeight;

    editorClassNames += content.customClass ? ' ' + content.customClass : '';

    var abc = model.regions;

    // instruct 24 hours relative pagecache
    var expires = new Date();
    expires.setDate(expires.getDate() + 1); // this handles overflow automatically
    response.setExpires(expires);

    model.editorClassNames = editorClassNames;
    return new Template('experience/components/commerce_assets/editorialRichText').render(model).text;
};
