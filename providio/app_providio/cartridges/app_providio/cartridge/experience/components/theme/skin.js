'use strict';

var Template = require('dw/util/Template');
var PageRenderHelper = require('*/cartridge/experience/utilities/PageRenderHelper.js');
var HashMap = require('dw/util/HashMap');
var HashSet = require('dw/util/HashSet');

var fontMap = {
    'source Sans': 'common/layout/font-loader/sourcesans',
    // eslint-disable-next-line quote-props
    'Roboto': 'common/layout/font-loader/roboto',
    'Nunito Sans': 'common/layout/font-loader/nunito'
};

// eslint-disable-next-line require-jsdoc
function getFontAttributes() {
    var metaDefinition = require('*/cartridge/experience/components/theme/skin.json');
    // eslint-disable-next-line dot-notation
    var fontGroup = metaDefinition['attribute_definition_groups'].filter(function (element) { return element.id === 'fonts'; });
    // eslint-disable-next-line dot-notation
    return fontGroup.pop()['attribute_definitions'].map(function (element) { return element.id; });
}

/**
 * Render logic for theming component.
 * @param {dw.experience.ComponentScriptContext} context The component script context object.
 * @returns {string} The template to be displayed
 */
module.exports.render = function (context) {
    var content = context.content;
    content.editMode = PageRenderHelper.isInEditMode();
    var model = new HashMap();
    var fontAttributes = getFontAttributes();
    var fonts = new HashSet();
    content.keySet().toArray().forEach(function (element) {
        model[element] = content[element];
        if (fontAttributes.indexOf(element) > -1 && fontMap[content[element]]) {
            fonts.add1(fontMap[content[element]]);
        }
    });
    model.fonts = fonts.toArray();

    return new Template('experience/components/decorator/skin').render(model).text;
};
