'use strict';

var actionEndpoint = 'Search-Show';

function getUrl(productSearch, id, value, selected, selectable) {
    var url = '';

    if (selected) {
        url = productSearch.urlRelaxAttributeValue(actionEndpoint, id, value).abs().toString();
    } else if (!selectable) {
        url = '#';
    } else {
        url = productSearch.urlRefineAttributeValue(actionEndpoint, id, value).abs().toString();
    }

    return url;
}

function getCategoryUrl(productSearch, id, value, selected) {
    var url = '';

    if (selected) {
        if (productSearch.category && productSearch.category.parent) {
            url = productSearch.urlRefineCategory(actionEndpoint, productSearch.category.parent.ID).abs().toString();
        } else {
            url = productSearch.urlRefineCategory(actionEndpoint, id).abs().toString();
        }
    } else {
        url = productSearch.urlRefineCategory(actionEndpoint, id).abs().toString();
    }

    return url;
}

function getPriceUrl(productSearch, selected, valueFrom, valueTo) {
    return selected ?
        productSearch.urlRelaxPrice(actionEndpoint).abs().toString() :
        productSearch.urlRefinePrice(actionEndpoint, valueFrom, valueTo).abs().toString();
}

function isAddRefinementsInURLEnabled() {
    return dw.system.Site.getCurrent().getCustomPreferenceValue('addRefinementsInURL');
}

function getSEOData(contentassetid) {
    if (contentassetid) {
        var ContentMgr = require('dw/content/ContentMgr');
        var ContentModel = require('*/cartridge/models/content');
        var apiContent = ContentMgr.getContent(contentassetid);
        if (apiContent) {
            var content = new ContentModel(apiContent, 'content/contentAsset');
            return content; 
        }
    }
    return false;
}

module.exports = {
    getUrl: getUrl,
    getPriceUrl: getPriceUrl,
    getCategoryUrl: getCategoryUrl,
    isAddRefinementsInURLEnabled: isAddRefinementsInURLEnabled,
    getSEOData: getSEOData
};
