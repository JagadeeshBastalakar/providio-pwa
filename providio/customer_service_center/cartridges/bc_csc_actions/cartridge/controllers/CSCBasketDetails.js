var BasketMgr = require('dw/order/BasketMgr');
var ISML = require('dw/template/ISML');
var Logger = require('dw/system/Logger').getLogger('basketDetails', 'CSC');

/**
 * Controller to display basket details
 */
exports.Start = function () {
    let basketId = request.httpParameterMap.basket_id.stringValue;
    this.basket = BasketMgr.getBasket(basketId);

    try {
        ISML.renderTemplate('basket/details.isml', {
            "basketId": this.basket.UUID,
            "basket": basket
        });
    } catch (e) {
        Logger.error('Error while rendering template');
        throw e;
    }
}

exports.Start.public = true;
