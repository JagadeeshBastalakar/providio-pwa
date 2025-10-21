'use strict';

var velocity = require('dw/template/Velocity');
var powerReviewsHelpers = require('*/cartridge/scripts/helpers/powerReviewsHelpers');
var Logger = require('dw/system/Logger').getLogger('PowerReview', 'PowerReview');


var reviewProvider = powerReviewsHelpers.getReviewProvider();
var prEnabled = powerReviewsHelpers.isPowerReviewsEnabled();
var prPages = powerReviewsHelpers.getPowerReviewsActionEndpoints();
var prShowOnRecommendation = powerReviewsHelpers.isPREnabledOnRecommendation();

/**
 * it will load after footer load
 * Renders power reviews script events.
 */

function afterFooter(pdict) {
    if (reviewProvider == 'powerReview' && prEnabled && prPages && prPages.indexOf(pdict.action) > -1) {
        try {
            var params = [];
            var prApiKey = powerReviewsHelpers.getApiKey();
            var prMerchantID = powerReviewsHelpers.getMerchantID();
            var prMerchantGroupID = powerReviewsHelpers.getMerchantGroupID();
            var prLocale = powerReviewsHelpers.getLocale();
            params.push('\'prEnabled\', $prEnabled');
            params.push('\'prApiKey\', $prApiKey');
            params.push('\'prMerchantID\', $prMerchantID');
            params.push('\'prMerchantGroupID\', $prMerchantGroupID');
            params.push('\'prLocale\', $prLocale');

            // render power review script for PDP
            if (pdict.action == 'Product-ShowInCategory' || pdict.action == 'Product-Show' || pdict.action == 'PowerReviews-WriteReview') {
                var productID = '';
                if (pdict.CurrentHttpParameterMap && pdict.CurrentHttpParameterMap.pid && pdict.CurrentHttpParameterMap.pid.stringValue) {
                    productID = pdict.CurrentHttpParameterMap.pid.stringValue;
                } else if (pdict.CurrentHttpParameterMap && pdict.CurrentHttpParameterMap.prProductID && pdict.CurrentHttpParameterMap.prProductID.stringValue){
                    productID = pdict.CurrentHttpParameterMap.prProductID.stringValue;
                } else if (pdict.page && pdict.productID) {
                    productID = pdict.productID;
                }
                // if product ID not found then exit the flow
                if (!productID) {
                    Logger.error('powerReviewHooks.js : Product not found');
                    return;
                }

                params.push('\'productID\', $productID');

                // remote include using velocity to avoid caching of templates
                var paramStr = params.length > 0 ? ', ' + params.join(', ') : '';
                velocity.render('$velocity.remoteInclude(\'PowerReviews-PDP\', \'action\', $action' + paramStr +')', {
                    velocity: velocity,
                    action: pdict.action,
                    prEnabled: prEnabled,
                    prApiKey: prApiKey,
                    prMerchantID: prMerchantID,
                    prMerchantGroupID: prMerchantGroupID,
                    prLocale: prLocale,
                    productID: productID
                });
            } else if (pdict.order) {
                var orderNo = pdict.order.orderNumber;
                params.push('\'orderNo\', $orderNo');
                // remote include using velocity to avoid caching of templates
                var paramStr = params.length > 0 ? ', ' + params.join(', ') : '';
                velocity.render('$velocity.remoteInclude(\'PowerReviews-PRBeacon\', \'action\', $action' + paramStr +')', {
                    velocity: velocity,
                    action: pdict.action,
                    prEnabled: prEnabled,
                    prApiKey: prApiKey,
                    prMerchantID: prMerchantID,
                    prMerchantGroupID: prMerchantGroupID,
                    prLocale: prLocale,
                    orderNo: orderNo
                });
            }
            // this will execute for PLP and recommendation sections
            if (pdict.action == 'Search-Show' || pdict.action == "Search-BestSellers" || prShowOnRecommendation) {
                var paramStr = params.length > 0 ? ', ' + params.join(', ') : '';
                velocity.render('$velocity.remoteInclude(\'PowerReviews-PLP\', \'action\', $action' + paramStr +')', {
                    velocity: velocity,
                    action: pdict.action,
                    prEnabled: prEnabled,
                    prApiKey: prApiKey,
                    prMerchantID: prMerchantID,
                    prMerchantGroupID: prMerchantGroupID,
                    prLocale: prLocale
                });
            }
        } catch (e) {
            var a = e;
            Logger.error('powerReviewHooks.js : exception occured = ' + e.message);
        }
    }
}

/**
 * Should be executed inside of the head tags
 * Renders power reviews library.
 */
function htmlHead(pdict) {
    if (reviewProvider == 'powerReview' && prEnabled) {
        var isOrderConfirmationPage = false;
        if (prPages && prPages.indexOf(pdict.action) > -1 && pdict.order) {
            isOrderConfirmationPage = true;
        }
        velocity.render("$velocity.remoteInclude('PowerReviews-HtmlHead', 'action', $action, 'isOrderConfirmationPage', $isOrderConfirmationPage)", {
            velocity: velocity,
            action: pdict.action,
            isOrderConfirmationPage: isOrderConfirmationPage
        });
    }
}

if (powerReviewsHelpers.isPowerReviewsEnabled) {
    module.exports = {
        afterFooter: afterFooter,
        htmlHead: htmlHead
    }
} else {
    module.exports = {
        afterFooter: function(){},
        htmlHead: function(){}
    }
}
