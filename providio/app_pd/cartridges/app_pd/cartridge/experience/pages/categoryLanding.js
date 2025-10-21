'use strict';

/* global request, response */

var Template = require('dw/util/Template');
var HashMap = require('dw/util/HashMap');
var PageRenderHelper = require('*/cartridge/experience/utilities/PageRenderHelper.js');

/**
 * Render logic for the product list page.
 *
 * @param {dw.experience.PageScriptContext} context The page script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commcerce Cloud Plattform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var page = context.page;
    model.page = page;

    var content = context.content;

    var CatalogMgr = require('dw/catalog/CatalogMgr');
    if (empty(content.category) && !empty(context.renderParameters)) {
        var renderParameters = JSON.parse(context.renderParameters);
        var queryParams = renderParameters.queryString.split('=');
        if (queryParams[0] !== 'cid') {
            var getCatId;
            if (queryParams[1].includes('&')) {
                var index = queryParams[1].indexOf('&');
                getCatId = queryParams[1].substring(0, index);
            }
            var catId = getCatId || queryParams[1];
            var catagory = CatalogMgr.getCategory(catId);
            content = { category: catagory };
        }
    }

    if (content.category) {
        var categoryId = content.category.ID;

        var ProductSearchModel = require('dw/catalog/ProductSearchModel');
        var searchHelper = require('*/cartridge/scripts/helpers/searchHelpers');
        var pageMetaHelper = require('*/cartridge/scripts/helpers/pageMetaHelper');
        var URLUtils = require('dw/web/URLUtils');

        var apiProductSearch = new ProductSearchModel();
        var params = { cgid: categoryId };
        apiProductSearch = searchHelper.setupSearch(apiProductSearch, params);
        apiProductSearch.search();
        var category = content.category;
        var cat = content.category.ID;
        model.categoryName = category.getDisplayName() || null;
        model.subHeading = category.custom && 'subHeading' in category.custom && category.custom.subHeading || '';
        model.description = category.description && category.description || '';

        var httpParams = request.httpParameterMap && request.httpParameterMap.get('params') ? JSON.parse(request.httpParameterMap.get('params')) : '';
        var queryString = httpParams && httpParams.custom ? JSON.parse(httpParams.custom).queryString : '';
        model.queryString = queryString;

        var breadcrumbs = [];
        var productHelper = require('*/cartridge/scripts/helpers/productHelpers');
        var categoryBreadCrumbs = productHelper.getAllBreadcrumbs(cat, null, breadcrumbs);
        model.breadcrumbs = categoryBreadCrumbs.reverse();

        // we do not need to execute the search, that is handled by a component, we just need the meta tags
        pageMetaHelper.setPageMetaTags(request.pageMetaData, apiProductSearch);
        model.canonicalUrl = URLUtils.abs('Search-Show', 'cgid', categoryId);
    }

    // automatically register configured regions
    model.regions = PageRenderHelper.getRegionModelRegistry(page);
    model.action = (context && context.renderParameters) ? JSON.parse(context.renderParameters).action : null;
    model.pdClpPage = 'CLP-Page';

    if (PageRenderHelper.isInEditMode()) {
        var HookManager = require('dw/system/HookMgr');
        HookManager.callHook('app.experience.editmode', 'editmode');
        model.resetEditPDMode = true;
        model.action = 'Search-Show'; // this is only for preview mode in BM
    }

    // instruct 24 hours relative pagecache as default
    // this might be adjusted by the components used within the page
    var expires = new Date();
    expires.setDate(expires.getDate() + 1); // this handles overflow automatically
    response.setExpires(expires);

    model.CurrentPageMetaData = PageRenderHelper.getPageMetaData(page);

    // render the page
    return new Template('experience/pages/categoryLanding').render(model).text;
};