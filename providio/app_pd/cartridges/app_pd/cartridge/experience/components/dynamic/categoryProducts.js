'use strict';

var Template = require('dw/util/Template');
var HashMap = require('dw/util/HashMap');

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
    model.categoryTitle = content.categoryTitle;
    model.tileUrl = content.tileUrl;
    model.products = content.tileUrl.products;
    model.categoryId = content.tileUrl.ID;
    model.viewType = content.viewType;
    var CatalogMgr = require('dw/catalog/CatalogMgr');
    var ProductSearchModel = require('dw/catalog/ProductSearchModel');
    var searchHelper = require('*/cartridge/scripts/helpers/searchHelpers');
    var ProductSearch = require('*/cartridge/models/search/productSearch');

    var apiProductSearch = new ProductSearchModel();
    var params = { cgid: content.tileUrl.ID };
    var httpParams = {};
    apiProductSearch = searchHelper.setupSearch(apiProductSearch, params, httpParams);
    var sortingRule = apiProductSearch.category.defaultSortingRule.ID;
    apiProductSearch.search();

    var breadcrumbs = [];
    var productHelper = require('*/cartridge/scripts/helpers/productHelpers');
    var categoryBreadCrumbs = productHelper.getAllBreadcrumbs(model.categoryId, null, breadcrumbs);

    var productSearch = new ProductSearch(
        apiProductSearch,
        params,
        sortingRule,
        CatalogMgr.getSortingOptions(),
        CatalogMgr.getSiteCatalog().getRoot()
    );
    model.productSearch = productSearch;
    model.apiProductSearch = apiProductSearch;
    model.maxSlots = 4;

    return new Template('experience/components/dynamic/productList/categoryProducts.isml').render(model).text;
};
