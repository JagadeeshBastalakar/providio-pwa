'use strict';

var ContentMgr = require('dw/content/ContentMgr');
var RESTResponseMgr = require('dw/system/RESTResponseMgr');

exports.getContentAsset = function () {
    var httpParams = request.httpParameterMap;
    var contentIdsParam = httpParams.get('c_asset_id').getStringValue();
    var siteId = httpParams.get('siteId') ? httpParams.get('siteId').getStringValue() : null;

    if (!contentIdsParam || !siteId) {
        RESTResponseMgr
            .createError(400, 'missing-parameters', 'Missing Parameters', 'c_asset_id and siteId are required')
            .render();
        return;
    }

    var contentIds = contentIdsParam.split(',');
    var result = {};

    contentIds.forEach(function (id) {
        var content = ContentMgr.getContent(id.trim());
        if (content && content.online) {
            result[id] = {
                id: content.ID,
                name: content.name,
                body: (content.custom && content.custom.body && content.custom.body.markup) || ''
            };
        } else {
            result[id] = null;
        }
    });

    RESTResponseMgr.createSuccess({
        success: true,
        content: result
    }).render();
};

exports.getContentAsset.public = true;
