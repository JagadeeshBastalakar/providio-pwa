'use strict';

/**
 * @module pagingHelpers
 */

var preferences = require('*/cartridge/config/preferences');

/**
 * @function getPagingModel
 * @description Helper function to get the paging model for the given list of products
 * @param {Object} req
 * @param {Object} options
 * @returns {Object}
 */
function getPagingModel(req, options) {
    var PagingModel = require('dw/web/PagingModel');
    var StringUtils = require('dw/util/StringUtils');

	var rangeBegin;
    var rangeClose;
    var size;
    var startIndex;
    var pagingModel = new PagingModel(options.elements, options.count);
    if (req.querystring) {
        size = parseInt(req.querystring.sz, 10);
        startIndex = req.querystring.start || 0;
    }

    pagingModel.setStart(startIndex || 0);
    pagingModel.setPageSize(size || options.defaultPageSize);
    var currentPage = pagingModel.currentPage;
    var maxPage = pagingModel.maxPage;
    var pageSize = pagingModel.pageSize;
    var totalCount = pagingModel.count;
    var start = pagingModel.start;
    var resultStart = StringUtils.formatInteger(start + 1);
    var resultEndIdx = start + pageSize;
    resultEndIdx = resultEndIdx > totalCount ? totalCount : resultEndIdx;
    var resultEnd = StringUtils.formatInteger(resultEndIdx);
    var lastPage = currentPage + 1 !== Math.ceil(totalCount / pageSize);
    var displayDots;

    // Evaluate dot position if page size is more then 5
    if (maxPage > 4) {
        if (currentPage < maxPage - 2 && currentPage >= 3) {
            displayDots = 'both';
            rangeClose = currentPage + 1;
            rangeBegin = currentPage - 1;

            if ((maxPage - rangeClose) === 2) {
                displayDots = 'begining';
                rangeClose++;
            } else if (rangeBegin === 2) {
                rangeBegin--;
                displayDots = 'end';
            }
        } else if (currentPage < maxPage - 2) {
            if (currentPage < 3) {
                rangeBegin = 1;
                rangeClose = 3;
            } else {
                rangeBegin = currentPage;
                rangeClose = currentPage + 2;
            }

            if ((maxPage - rangeClose) === 2) {
                rangeClose++;
            } else {
                displayDots = 'end';
            }
        } else if (currentPage >= maxPage - 2) {
            rangeBegin = maxPage - 3;
            rangeClose = maxPage;

            if (rangeBegin === 2) {
                rangeBegin--;
            } else {
                displayDots = 'begining';
            }
        }
    } else {
        rangeBegin = 0;
        rangeClose = maxPage;
    }


    return {
        pageURL: options.pageURL,
        pagingModel: pagingModel,
        pageCount: pagingModel.pageCount,
        pageSize: pageSize,
        totalCount: totalCount,
        currentPage: currentPage,
        rangeStart: parseInt(rangeBegin, 10),
        rangeEnd: parseInt(rangeClose, 10),
        resultStart: resultStart,
        resultEnd: resultEnd,
        maxPage: maxPage,
        lastPage: lastPage,
        displayDots: displayDots
    };
}

// exports
module.exports = {
    getProductsPagingModel: function (productSearchModel, req) {
        var options = {
            elements: productSearchModel.productSearch.productSearchHits,
            pageURL: productSearchModel.productSearch.url('Search-ShowAjax'),
            count: productSearchModel.count,
            defaultPageSize: preferences.defaultPageSize,
            itemsToDisplay: 12
        };
        return getPagingModel(req, options);
    }
};
