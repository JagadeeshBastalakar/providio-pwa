'use strict';

var Template = require('dw/util/Template');
var HashMap = require('dw/util/HashMap');
var PageRenderHelper = require('*/cartridge/experience/utilities/PageRenderHelper.js');

/**
 * Render logic for productTilesCarousel. Tiles can be added as many as needed
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commcerce Cloud Plattform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var content = context.content;

	model.heading = content.heading ? content.heading : null;

    model.regions = PageRenderHelper.getRegionModelRegistry(context.component);
	
    return new Template('experience/components/commerce_layouts/productTilesCarousel').render(model).text;
};

