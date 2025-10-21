'use strict';

var Template = require('dw/util/Template');
var HashMap = require('dw/util/HashMap');
var PageRenderHelper = require('*/cartridge/experience/utilities/PageRenderHelper.js');
var Helper = require('../../utils/pd-helpers.js');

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
    model.boxShadow = content.boxShadow;

    //  heading specification
    model.mobileOnlyCarouel = content.mobileOnlyCarouel ? content.mobileOnlyCarouel : null;
    model.isDiscoverRV = content.isDiscoverRV ? content.isDiscoverRV : null;
    model.subtitle = content.subtitle ? content.subtitle : null;
    model.secondaryHeading = content.secondaryHeading ? content.secondaryHeading : null;
    model.NoTilesToShowAsCarousel = content.NoTilesToShowAsCarousel ? content.NoTilesToShowAsCarousel : null;
    model.totalNumberOfTilesInCarousel = content.totalNumberOfTilesInCarousel ? content.totalNumberOfTilesInCarousel : null;
    model.textHeadingColor = content.textHeadingColor;
    model.tileImagePosition = content.tileImagePosition;
    model.noOfTiles = content.noOfTiles;
    model.correspondenceId = content.correspondenceId ? content.corrspondanceId.replace(/[^a-z0-9\s]/gi, '').replace(/[_\s]/g, '').toLowerCase() : null;
    model.description = content.description ? content.description : null;

    // Spacing specification
    model.topMargin = content.topMargin ? content.topMargin : null;
    model.bottomMargin = content.bottomMargin ? content.bottomMargin : null;
    model.topPadding = content.topPadding ? content.topPadding : null;
    model.bottomPadding = content.bottomPadding ? content.bottomPadding : null;

    //Button configuration
    model.button1link = content.button1link ? content.button1link : null;
    model.button1text = content.button1text ? content.button1text : null;
    model.button1type = Helper.buttonTypeClass(content.button1type);

    return new Template('experience/components/commerce_layouts/fourTileContainer').render(model).text;
};
