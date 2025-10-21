'use strict';
var Site = require('dw/system/Site');
var realmId = Site.getCurrent().getCustomPreferenceValue('relamId');

/*
* Creates the view product activity request object.
* @param {Object} product - Product object
* @param {string} hashedCustomerID - Hasehd Id of the customer
*/
function createViewProductRequestObject(product, hashedCustomerID){       
    var requestObject = {
       product : {
          id: product.masterProductId,
          sku: product.id,
          altId: '',
          altIdType: ''
        },
        userId : hashedCustomerID,
        realm : realmId
    }
    return requestObject;
}

/*
* Creates the view reco activity request object.
* @param {Object} product - Product object
* @param {string} hashedCustomerID - Hasehd Id of the customer
* @param {string} recoUUID - Reco uuid obtained the from view product activity response.
*/
function createViewRecoRequestObject(product, hashedCustomerID, recoUUID){       
    var recommenderName = Site.getCurrent().getCustomPreferenceValue('einsteinrecommendername');
    var requestObject = {
        recommenderName : recommenderName,
        __recoUUID : recoUUID,
        products : [
            {
                id: product.masterProductId,
                sku: product.id,
            }
        ],
        userId : hashedCustomerID,
        realm : realmId
    }
    return requestObject;
}

/*
* Making Einstein API calls to pass the data.
* @param {Object} product - Product object
* @param {string} hashedCustomerID - Hashed Id of the customer
*/
function sendActivities(product, hashedCustomerID) {
    var Logger = require('dw/system').Logger;
    var esinteinServices = require('*/cartridge/scripts/services/esinteinServices');
    var sendViewProductRequestObject = createViewProductRequestObject(product, hashedCustomerID);
    // Initialize service
    var viewProductService = esinteinServices.sendViewProduct();
    // Invoke service
    var viewProductResult = viewProductService.call(sendViewProductRequestObject);
    if (viewProductResult.error === 0 && viewProductResult.status === "OK") {
        var recoUUID = viewProductResult.object.uuid;
        var sendViewRecoRequestObject = createViewRecoRequestObject(product, hashedCustomerID, recoUUID);
        // Initialize Reco service
        var recoService = esinteinServices.sendViewReco();
        // Invoke service
        var recoResult = recoService.call(sendViewRecoRequestObject);
        if (recoResult.error !== 0 && recoResult.status !== "OK") {
            Logger.error("recoResult errorMessage : " + recoResult.errorMessage);
        }
    } else {
        Logger.error("viewProductResult errorMessage :" + viewProductResult.errorMessage);
    }
}

module.exports = {
    createViewProductRequestObject : createViewProductRequestObject,
    createViewRecoRequestObject : createViewRecoRequestObject,
    sendActivities : sendActivities
};
