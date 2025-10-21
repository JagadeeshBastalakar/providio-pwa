'use strict';

/**
 * @module feeds/content
 */

/**
 * @type {dw.content.ContentSearchModel}
 */
const ContentSearchModel = require('dw/content/ContentSearchModel');
/**
 * @type {dw.content.ContentMgr}
 */
const ContentMgr = require('dw/content/ContentMgr');

/**
 * @type {module:models/export~Export}
 */
const Export = require('../models/export');

/**
 * @type {module:models/export~Export}
 */
var exportModel;

/**
 * @type {dw.content.ContentSearchModel}
 */
var CSM;

/**
 * @type {dw.web.URLUtils}
 */
const URLUtils = require('dw/web/URLUtils');

function beforeStep(parameters, stepExecution) {
    exportModel = new Export(parameters, function(em){
        CSM = new ContentSearchModel();
        CSM.setFolderID(ContentMgr.siteLibrary.root.ID);
        CSM.setRecursiveFolderSearch(true);
        CSM.search();
        return CSM.getContent();
    });
    exportModel.writeHeader();
}

function getTotalCount(parameters, stepExecution) {
    return CSM.getCount();
}

function read(parameters, stepExecution) {
    return exportModel.readNext();
}

/**
 * @param {dw.content.Content} content
 * @param parameters
 * @param stepExecution
 * @returns {void|Array}
 */
function process(content, parameters, stepExecution) {
    var skip = false;
    if (exportModel.isIncremental) {
        if (content.lastModified < exportModel.lastExported) {
            skip = true;
        }
    }
    // adding logic to retrive all the assigned folders of a content object separated by comma
    var folders = '';
    if (content.folders && content.folders.length > 0) {
        var apiFolders = content.folders;
        for (var i = 0; i < apiFolders.length; i++) {
            folders += apiFolders[i] && apiFolders[i].ID;
            if (i != apiFolders.length -1) {
                folders += ","
            }
        }
    }
    if (!skip) {
        var data = {
            Content: content,
            ContentLink: URLUtils.abs('Page-Show','cid', content.getID()),
            Folders: folders
        };
        return exportModel.buildRow(data);
    }
}

function write(lines, parameters, stepExecution) {
    for (var i = 0; i < lines.size(); i++) {
        exportModel.writeRow(lines.get(i));
    }
}

function afterStep(success, parameters, stepExecution) {
    exportModel.close();
}

module.exports = {
    beforeStep: beforeStep,
    getTotalCount: getTotalCount,
    read: read,
    process: process,
    write: write,
    afterStep: afterStep
};
