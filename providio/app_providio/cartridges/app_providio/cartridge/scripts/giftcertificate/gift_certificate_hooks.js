'use strict';

var Status = require('dw/system/Status');
var gcHelper = require('~/cartridge/scripts/giftcertificate/helper/gcHelper');

/**
 * This will update the request by Gift Certificate code.
 *
 * @param {Object} giftCertificateRequest - giftCertificate
 * @returns {Object} status - status
 */
function beforePOST(giftCertificateRequest) {
    var requestHeaders = request.getHttpHeaders();

    /* ######################################################
    # Creates a new gift certificate with issued status
	########################################################*/
    var createNewGC = requestHeaders.get('x-gc-createnew');
    if (createNewGC) {
        return gcHelper.createNewGc(requestHeaders, giftCertificateRequest);
    }

    /*##########################################################
    # Get all gift certificate balance linked to customer number
	############################################################*/
    var getBalance = requestHeaders.get('x-gc-getbalance');
    if (getBalance && !giftCertificateRequest.giftCertificateCode) {
        var customerNumber = requestHeaders.get('x-gc-redeem-customerno');
        return gcHelper.getGcBalance(customerNumber, giftCertificateRequest, null);
    }

    /* #################################################################################################
    # Updates Gift Certificate from pending to issued status using merchant ID or Gift Certificate Code
	###################################################################################################*/
    var updateStatus = requestHeaders.get('x-gc-update-status');
    if (updateStatus) {
        return gcHelper.updateGc(requestHeaders, giftCertificateRequest);
    }

    /*######################################################
    # Links a gift certificate to venue customer number
	########################################################*/
    var linkGC = requestHeaders.get('x-gc-link');
    if (linkGC) {
        return gcHelper.linkGc(requestHeaders, giftCertificateRequest);
    }

    /*######################################################
    # Redeems a gift certificate with venue customer number
	########################################################*/
    var redeemGC = requestHeaders.get('x-gc-redeem');
    if (redeemGC) {
        return gcHelper.reedemGc(requestHeaders, giftCertificateRequest);
    }

    return new Status(Status.OK);
}

/**
 * This will triggers email if this OCAPI is being called only to trigger gc emails.
 *
 * @param {Object} giftCertificate - giftCertificate
 * @returns {Object} status - status
 */
function modifyPOSTResponse(giftCertificate, giftCertificateResponse) {
    var requestHeaders = request.getHttpHeaders();

    /*##########################################################
    # Get all gift certificate balance linked to customer number
	############################################################*/
    var getBalance = requestHeaders.get('x-gc-getbalance');
    var redeemGC = requestHeaders.get('x-gc-redeem');
    if (getBalance || redeemGC) {
        var customerNumber = requestHeaders.get('x-gc-redeem-customerno');
        return gcHelper.getGcBalance(customerNumber, null, giftCertificateResponse);
    }

    return new Status(Status.OK);
}

module.exports = {
    beforePOST: beforePOST,
    modifyPOSTResponse: modifyPOSTResponse
};

