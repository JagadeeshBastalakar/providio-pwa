'use strict';

var base = module.superModule;

var Resource = require('dw/web/Resource');
var collections = require('*/cartridge/scripts/util/collections');

function getOgSubscriptionMsg(productID, subscriptionOptins) {
    var ogSubscriptionMsg = null;
    var frequencyPeriods = {
        1: "days",
        2: "weeks",
        3: "months"
    };

    subscriptionOptins.forEach(function (optin) {
        if (optin.product === productID) {
            var frequency = optin.tracking_override.every;
            var period = frequencyPeriods[optin.tracking_override.every_period];
            ogSubscriptionMsg = Resource.msgf('subscription.msg', 'account', '', frequency, period)
        }
    });

    return ogSubscriptionMsg;
}

/**
 * Order class that represents the current order
 * @param {dw.order.LineItemCtnr} lineItemContainer - Current users's basket/order
 * @param {Object} options - The current order's line items
 * @param {Object} options.config - Object to help configure the orderModel
 * @param {string} options.config.numberOfLineItems - helps determine the number of lineitems needed
 * @param {string} options.countryCode - the current request country code
 * @constructor
 */
function OrderModel(lineItemContainer, options) {
    base.call(this, lineItemContainer, options);

    // add ordergroove subscription message to line items
    if (dw.system.Site.getCurrent().getCustomPreferenceValue('subscriptionProvider') == 'ordergroove' && !empty(this.shipping)) {
        var subscriptionOptins = 'subscriptionOptins' in lineItemContainer.custom ? JSON.parse(lineItemContainer.custom.subscriptionOptins) : null;
        if (!empty(subscriptionOptins)) {
            this.shipping.forEach(function (shipping) {
                shipping.productLineItems.items.forEach(function (item) {
                    item.ogSubscriptionMsg = getOgSubscriptionMsg(item.id, subscriptionOptins);
                })
            });
        }
    }
}

module.exports = OrderModel;
