'use strict';

/**
 * Extending the modifyGETResponse hook to generate url for page designer custom editor
 * Will return the usual content search result in other scenarios
 *
 * @param {Object} doc the request object
 */
module.exports.modifyGETResponse = function (doc) {
    var currentSite = require('dw/system/Site').getCurrent();
    var URLUtils = require('dw/web/URLUtils');
    var URLAction = require('dw/web/URLAction');
    var URLParamter = require('dw/web/URLParameter');
    // adding the below block of code to build URL for page designer custom editor
    if (request.httpParameters && request.httpParameters.linkData && doc.query === 'buildUrl') {
        var linkArr = request.httpParameters.linkData[0].split(',');
        var url = linkArr.length == 3 ? new URLUtils.url(new URLAction(linkArr[0], currentSite.ID), new URLParamter(linkArr[1], linkArr[2])) : '';
        var result = url ? url.toString() : '';
        doc.query = result;
    }
};