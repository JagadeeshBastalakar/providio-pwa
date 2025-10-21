'use strict';

var Template = require('dw/util/Template');
var HashMap = require('dw/util/HashMap');
var PageRenderHelper = require('*/cartridge/experience/utilities/PageRenderHelper.js');

/**
 * Render logic for the storefront.search box component
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @returns {string} template to be displayed
 */
module.exports.render = function (context) {
    var model = new HashMap();
    var URLUtils = require('dw/web/URLUtils');
    var content = context.content;
    model.regions = PageRenderHelper.getRegionModelRegistry(context.component);
    model.searchText = content.searchText;
    model.buttonText = content.buttonText;
    var brandContainer = {"a" : [], "b" : [], "c" : [], "d" : [], "e" : [], "e" : [], "d" : [], "e" : [], "f" : [], "g" : [],
    "h" : [], "i" : [], "j" : [], "k" : [], "l" : [], "m" : [], "n" : [], "o" : [], "p" : [], "p" : [], "q" : [],
    "r" : [], "s" : [], "t" : [], "u" : [], "v" : [], "w" : [], "x" : [], "y" : [], "z" : []};
    var brandJSON = content.allbrands ? JSON.parse(content.allbrands) : {};
    Object.keys(brandJSON).forEach(function (brand) {
        var brandLetter = brand.charAt(0);
        brandLetter = brandLetter.toLowerCase();
        if (brandLetter) {
            brandContainer[brandLetter].push([URLUtils.url("Search-Show", 'cgid', brand),  brandJSON[brand], brand]);
        }
    });

    model.allBrands = brandContainer;
    model.allBrandLetters = Object.keys(brandContainer);
    return new Template('experience/components/commerce_assets/searchBrandField').render(model).text;
};
