'use strict';

/**
 * Renders app.template.htmlHead hook content
 * @param {dw.system.PipelineDictionary} pdict - Pipeline Dictionary
 * @returns {string} content to return in hook
 */
function htmlHead(pdict) {
    var seoHelpers = require('*/cartridge/scripts/helpers/seoHelper');
    var returnStr = '';
    returnStr += seoHelpers.renderHreflang(pdict);
    return returnStr;
}

module.exports = {
    htmlHead: htmlHead
};
