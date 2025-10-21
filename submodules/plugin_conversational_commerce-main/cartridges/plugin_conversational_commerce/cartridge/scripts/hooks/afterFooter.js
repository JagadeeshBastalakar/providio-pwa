'use strict';

/**
 * Render the embedded service deployment code snippet
 */
function afterFooter() {
    var Site = require('dw/system/Site');
    var Velocity = require('dw/template/Velocity');

    var currentSite = Site.current;

    var enableEmbeddedMessaging = false;
    var embeddedMessagingCodeSnippet = null;

    if (currentSite) {
        if (Object.hasOwnProperty.call(currentSite.preferences.custom, 'enableEmbeddedMessaging')) {
            enableEmbeddedMessaging = currentSite.getCustomPreferenceValue('enableEmbeddedMessaging');
        }
        if (Object.hasOwnProperty.call(currentSite.preferences.custom, 'embeddedMessagingCodeSnippet')) {
            embeddedMessagingCodeSnippet = currentSite.getCustomPreferenceValue('embeddedMessagingCodeSnippet');
        }
    }

    if (enableEmbeddedMessaging && embeddedMessagingCodeSnippet) {
        Velocity.render(embeddedMessagingCodeSnippet, null);
    }
}

module.exports = {
    afterFooter: afterFooter
};
