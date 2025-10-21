var BasketMgr = require('dw/order/BasketMgr');
var ISML = require('dw/template/ISML');
var Logger = require('dw/system/Logger').getLogger('bulkorder', 'CSC');
var bulkOrderHelper = require('*/cartridge/scripts/helpers/bulkOrderHelper');

/**
 * Controller to display the CSV upload form
 */
exports.Start = function () {
    let basketId = request.httpParameterMap.basket_id.stringValue;
    this.basket = BasketMgr.getBasket(basketId);
    try {
        ISML.renderTemplate('basket/bulkOrders/bulkorders_form.isml', {
            "basketId": this.basket.UUID,
            "basket": basket
        });
    } catch (e) {
        Logger.error('Error while rendering template');
        throw e;
    }
}

/**
 * Controller to display upload csv and create basket
 */
exports.Execute = function () {
    let error = {};
    let basketId = request.httpParameterMap.basket_id.stringValue;
    this.basket = BasketMgr.getBasket(basketId);
    var Transaction = require('dw/system/Transaction');

    // Upload file to Impex unde CSC folder
    var fileresponse = bulkOrderHelper.uploadCSV();

    if (!fileresponse.error) {
        var validationResponse = bulkOrderHelper.validateCSV(fileresponse.file);
        if (!validationResponse.error) {
            var shipmentResponse = bulkOrderHelper.createShipments(this.basket, validationResponse.orderData);
            if (!shipmentResponse.error) {
                Transaction.wrap(function () {
                    dw.system.HookMgr.callHook("dw.ocapi.shop.basket.calculate", "calculate", basket);
                });
            } else {
                error = shipmentResponse;
            }

        } else {
            error = validationResponse;
        }
    } else {
        error = fileresponse;
    }

    try {
        ISML.renderTemplate('basket/bulkOrders/bulkorders_form.isml', {
            "status": error,
            "basketId": basketId,
            "basket": basket,
            "validationMsg": validationResponse.message
        });
    } catch (e) {
        Logger.error('Error while rendering template ');
        throw e;
    }
}

exports.Execute.public = true;
exports.Start.public = true;
