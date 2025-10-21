'use strict';

var base = module.superModule;

/**
 * Retrieves the Category Landing Page, if available in Page Designer
 * @param {Object} categoryID - the category ID as determined from the request
 * @returns {Object} a lookup result with these fields:
 *  * page - the page that is configured for this category, if any
 *  * invisiblePage - the page that is configured for this category if we ignore visibility, if it is different from page
 *  * aspectAttributes - the aspect attributes that should be passed to the PageMgr, null if no page was found
 */
function getPageDesignerCategoryPage(categoryID) {
    var CatalogMgr = require('dw/catalog/CatalogMgr');
    var PageMgr = require('dw/experience/PageMgr');
    var HashMap = require('dw/util/HashMap');

    var category = CatalogMgr.getCategory(categoryID);

    if (category === null) {
        return {
            page: null,
            invisiblePage: null,
            aspectAttributes: null
        };
    }
    var clpContentPageID = 'clpContentPageID' in category.custom && category.custom.clpContentPageID;
    var clpPage = PageMgr.getPage(clpContentPageID);
    if (clpPage) {
        var aspectAttributes = new HashMap();
        aspectAttributes.category = category;
        return {
            page: clpPage,
            invisiblePage: null,
            aspectAttributes: aspectAttributes
        };
    }
    var page = PageMgr.getPageByCategory(category, true, 'plp');
    var invisiblePage = PageMgr.getPageByCategory(category, false, 'plp');

    if (page) {
        var aspectAttributes = new HashMap();
        aspectAttributes.category = category;

        return {
            page: page,
            invisiblePage: page.ID !== invisiblePage.ID ? invisiblePage : null,
            aspectAttributes: aspectAttributes
        };
    }

    return {
        page: null,
        invisiblePage: invisiblePage,
        aspectAttributes: null
    };
}

function getQueryParams(context, categoryId) {
        var queryParams;
        var Encoding = require('dw/crypto/Encoding');
        var httpParams = 'params' in request.httpParameters && request.httpParameters.params && request.httpParameters.params.length > 0 && JSON.parse(request.httpParameters.params[0]);
        httpParams = httpParams && httpParams.custom && JSON.parse(httpParams.custom);
        if (context && httpParams) {
            if (httpParams && httpParams.queryString) {
                queryParams = httpParams.queryString.split('&');
            }
        }
        var params = {};
        var HashMap = require('dw/util/HashMap');
        var preferences = new HashMap();
        if (queryParams) {
            queryParams.forEach(function (ele) {
                var eleArray = ele.split('=');
                params[eleArray[0]] = eleArray[1];
                if (eleArray[0].indexOf('prefv') == 0 || eleArray[0].indexOf('prefn') == 0) {
                    preferences.put(eleArray[0], eleArray[1]);
                }
            });
        } else {
            params.cgid = categoryId;
        }
        if (preferences.length > 1) {
            var refinements = {};
            for (var i = 1; i <= preferences.length/2; i++) {
                if (preferences.containsKey('prefn' + i) && preferences.containsKey('prefv' + i)){
                    refinements[preferences.get('prefn'+ i)] = Encoding.fromURI(preferences.get('prefv'+ i));
                }
            }
            params.preferences = refinements;
        }
        return params;
    }

module.exports = {
	getPageDesignerCategoryPage: getPageDesignerCategoryPage,
	getQueryParams : getQueryParams
};

Object.keys(base).forEach(function (prop) {
    // eslint-disable-next-line no-prototype-builtins
    if (!module.exports.hasOwnProperty(prop)) {
        module.exports[prop] = base[prop];
    }
});
