'use strict';

/* global dw request response empty */

var base = module.superModule;

/**
 * Get gift cards balance of customer
 * @param {string} customerNumber - current customer's number
 * @returns {Object} result - an object that contains information about the gift card
 */
function getGiftCardBalance(customerNumber) {

	var collections = require('*/cartridge/scripts/util/collections');
    var SystemObjectMgr = require('dw/object/SystemObjectMgr');
    var Logger = require('dw/system/Logger');

    var isValidCard = false;
    var gcBalance = 0;
    try {
        if (customerNumber) {
            var giftCards = SystemObjectMgr.querySystemObjects('GiftCertificate', 'custom.externalCustomerNumber={0} and status!=3', null, customerNumber).asList();
            if (giftCards) {
                collections.forEach(giftCards, function (giftCard) {
                    if (validateGiftCertificate(giftCard)) {
                        gcBalance += giftCard.getBalance().value;
                    }
                });
            } else  {
                throw new Error();
            }
            gcBalance = gcBalance.toFixed(2);
            return gcBalance;
        }

    } catch (error) {
        Logger.error('Error in fetching giftcards : {0}', error.message);
        return gcBalance;
    }
}

function validateGiftCertificate(gc) {

	var isValidCard = false;

    if (!gc || !gc.isEnabled() || (gc.getStatus() === gc.STATUS_PENDING)) {// make sure exists
    	isValidCard = false;
    } else if (gc.getStatus() === gc.STATUS_REDEEMED) {// make sure it has not been fully redeemed
    	isValidCard = false;
    } else {
    	isValidCard = true;
    }

    return isValidCard;
}

base.getGiftCardBalance = getGiftCardBalance;
base.validateGiftCertificate = validateGiftCertificate;

module.exports = base;