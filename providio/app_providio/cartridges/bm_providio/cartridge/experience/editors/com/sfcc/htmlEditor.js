'use strict';

var Site = require('dw/system/Site');
var URLAction = require('dw/web/URLAction');
var URLUtils = require('dw/web/URLUtils');

/**
 *
 * Initialises the Custom HTML Editor.
 * @param {Object} editor - object representing a custom attribute editor
 */
module.exports.init = function (editor) {
    //This does nothing for now, but it's required by Page Designer to load a custom field.
    var url = 'https://{host_name}/s/{site_id}/dw/shop/v23_2/content_search?client_id={client_id}&q=buildUrl';
    var currentSite = Site.getCurrent();
    var clientID = currentSite.getCustomPreferenceValue('ocapiClientID');
    url = url.replace('{host_name}', currentSite.httpsHostName).replace('{site_id}', currentSite.getID()).replace('{client_id}', clientID);
    editor.configuration.put('linkBuilderUrl', url);
};
