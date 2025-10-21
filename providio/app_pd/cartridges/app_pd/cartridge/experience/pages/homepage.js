var Template = require('dw/util/Template');
var HashMap = require('dw/util/HashMap');
var PageRenderHelper = require('*/cartridge/experience/utilities/PageRenderHelper.js');

/**
 * Rendering logic for the page type `homepage`.
 *
 * @param {dw.experience.PageScriptContext} context the component script context
 */
exports.render = function (context) {
    var model = new HashMap();
    // required for SFRA
    model.CurrentPageMetaData = request.pageMetaData;
    model.action = 'Home-Show';
    // automatically register configured regions
    model.regions = PageRenderHelper.getRegionModelRegistry(context.page);
    model.canonicalUrl = dw.web.URLUtils.url('Home-Show');

    return new Template('experience/pages/homePage').render(model).text;
};
