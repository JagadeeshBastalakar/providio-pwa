'use strict';

var Site = require('dw/system/Site');
var LOGGER = require('dw/system/Logger').getLogger('gtm', 'events');
var helper = require('*/cartridge/scripts/ga/helper');
var velocity = require('dw/template/Velocity');

var isGAEnabled = Site.getCurrent().getCustomPreferenceValue('isGoogleAnalyticsEnabled');
var headerScript = Site.getCurrent().getCustomPreferenceValue('gaHeaderScript');

function tracking(pdict) {
    var action = pdict.action;

    switch (action) {
        case 'Cart-Show':
            return helper.trackCartDetails(pdict, action);
            break;
        case 'Checkout-Begin':
            return helper.trackCheckoutDetails(pdict, action);
            break;
        case 'Order-Confirm':
            return helper.trackPurchaseDetails(pdict);
        default:
            return;
    } 

    return;
}

function beforeHeader() {
    if (isGAEnabled && headerScript) {
        velocity.render(headerScript, {});
    }
}

function htmlHead(pdict) {
    var renderTemplateHelper = require('*/cartridge/scripts/renderTemplateHelper');
    // uncache this response
    response.setExpires(0);

    try {
        var params = Object.create(null);
        params.isGAEnabled = isGAEnabled;
        params.gtmLoadEvents = tracking(pdict);
        params.JSUrl = dw.web.URLUtils.staticURL('/js/gtag.js');

        velocity.render(renderTemplateHelper.getRenderedHtml(params, 'gtag'), {});
    } catch (e) {
        LOGGER.error("[events.js] Error while loading GTM events. \n 1) Error Message: {0} \n 1) Error{1}", e.message, e.stack);
    }
}

// ensure gtm events fires if analytics are enabled
if (isGAEnabled) {
    exports.htmlHead = htmlHead;
    exports.beforeHeader = beforeHeader;
} else {
    exports.htmlHead = function () {};
    exports.beforeHeader = function () {};
}
