'use strict';

var Status = require('dw/system/Status');
var GiftCertificate = require('dw/order/GiftCertificate');
var GiftCertificateMgr = require('dw/order/GiftCertificateMgr');
var SystemObjectMgr = require('dw/object/SystemObjectMgr');
var Site = require('dw/system/Site');

var giftCertHelper = require('*/cartridge/scripts/helpers/giftCertHelpers');

/* ######################################################
# Creates a new gift certificate with issued status
########################################################*/
function createNewGc(requestHeaders, giftCertificateRequest) {

    var amount = requestHeaders.get('x-gc-createnew-amount');
    var message = requestHeaders.get('x-gc-createnew-message') || '';
    var senderName = requestHeaders.get('x-gc-createnew-sendername');
    var senderEmail = requestHeaders.get('x-gc-createnew-senderemail') || '';
    var recipientEmail = requestHeaders.get('x-gc-createnew-recipientemail');
    var recipientName = requestHeaders.get('x-gc-createnew-recipientname');
    var orderNo = requestHeaders.get('x-gc-redeem-orderno') || '';

    if (amount && senderName && recipientEmail && recipientName) {
        var newGC = GiftCertificateMgr.createGiftCertificate(amount);
        newGC.setRecipientEmail(recipientEmail);
        newGC.setRecipientName(recipientName);
        newGC.setSenderName(senderName);
        newGC.setMessage(message);
        newGC.setStatus(GiftCertificate.STATUS_PENDING);
        newGC.setOrderNo(orderNo);
        newGC.custom.senderEmail = senderEmail;
        newGC.custom.baseEncodedGcCode = require('dw/util/StringUtils').encodeBase64(newGC.giftCertificateCode);

        // update the request with new gc code
        giftCertificateRequest.giftCertificateCode = newGC.giftCertificateCode;
    } else {
        return new Status(Status.ERROR, 'One of the Required Parameter is missing', 'Please pass required parameters in request headers');
    }

    return new Status(Status.OK);
}

/*##########################################################################
# Returns a gift certificate balance linked to customer number or by GC code
############################################################################*/
function getGcBalance(customerNumber, giftCertificateRequest, giftCertificateResponse) {

    var collections = require('*/cartridge/scripts/util/collections');

    if (customerNumber) {
        var customerGiftCards = SystemObjectMgr.querySystemObjects('GiftCertificate', 'custom.externalCustomerNumber={0} and status!=3', null, customerNumber).asList();
        if (giftCertificateResponse) {
            var isValidCard = false;
            var gcBalance = 0;
            var gcAmount = 0;
            if (!customerGiftCards.empty) {
                collections.forEach(customerGiftCards, function (giftCard) {
                    gcAmount += giftCard.getAmount().value;
                    if (validateGiftCertificate(giftCard)) {
                        gcBalance += giftCard.getBalance().value;
                    }
                });
            }

            // update response
            giftCertificateResponse.balance = gcBalance;
            giftCertificateResponse.amount = gcAmount;
            for (var key in giftCertificateResponse) {
                if (key != 'balance' && key != 'amount') {
                    delete giftCertificateResponse[key];
                }
            }
        } else if (giftCertificateRequest) {
            if (customerGiftCards.empty) {
                return new Status(Status.ERROR, 'No gift Cards linked to customer: ' + customerNumber);
            }
            // update the request with new gc code
            giftCertificateRequest.giftCertificateCode = customerGiftCards[0].getGiftCertificateCode();
        }
    }

    return new Status(Status.OK);
}

/*#################################################################################################
# Updates Gift Certificate from pending to issued status using merchant ID or Gift Certificate Code
###################################################################################################*/
function updateGc(requestHeaders, giftCertificateRequest) {

    var merchantID = requestHeaders.get('x-gc-merchantid');
    var gcCode = requestHeaders.get('x-gc-gccode');
    var sendEmail = Site.getCurrent().getCustomPreferenceValue('enableOCAPIGCEmailIssued');

    if (merchantID || gcCode) {
        var giftCertificate;

        // try to get Gift Certificate
        if (merchantID) {
            giftCertificate = GiftCertificateMgr.getGiftCertificateByMerchantID(merchantID);
            if (!giftCertificate) {
                return new Status(Status.ERROR, 'Gift Cert Update failed.', 'No Gift Certificate Exists with MerchantID {0}.', merchantID);
            }
        } else if (gcCode) {
            giftCertificate = GiftCertificateMgr.getGiftCertificateByCode(gcCode);
            if (!giftCertificate) {
                return new Status(Status.ERROR, 'Gift Cert Update failed.', 'No Gift Certificate Exists with Code {0}.', gcCode);
            }
        }

        // update the status of the giftCertificate to issued
        giftCertificate.setStatus(GiftCertificate.STATUS_ISSUED);

        // send email
        if (sendEmail) {
            sendGCIssuedEmail(giftCertificate);
        }

        // update the request with new gc code
        giftCertificateRequest.giftCertificateCode = giftCertificate.giftCertificateCode;

        // // trigger gc event
        // if (giftCertificate.status === 1) {
        //     giftCertHelper.triggerGCSegmentEvent(giftCertificate);
        // }

    } else {
        return new Status(Status.ERROR, 'MerchantID/GiftCardNumber is Empty. Please pass x-gc-merchantid or x-gc-gccode parameter in the request headers');
    }

    return new Status(Status.OK);
}

/*######################################################
# Redeems a gift certificate with venue customer number
########################################################*/
function reedemGc(requestHeaders, giftCertificateRequest) {

    var BasketMgr = require('dw/order/BasketMgr');

    var basket = BasketMgr.getCurrentOrNewBasket();
    var customerNumber = requestHeaders.get('x-gc-redeem-customerno');
    var amount = requestHeaders.get('x-gc-redeem-amount');
    var orderNo = requestHeaders.get('x-gc-redeem-orderno') || '';

    if (!customerNumber || !amount) {
        return new Status(Status.ERROR, 'Required parameters are missing', 'Please pass the required parameters in request headers.');
    }

    var query = 'custom.externalCustomerNumber = {0} AND status != 3 AND status != 0 AND enabled = {1}';
    var availableGCs = SystemObjectMgr.querySystemObjects('GiftCertificate', query, 'creationDate desc', customerNumber, true);

    if (availableGCs.count === 0) {
        return new Status(Status.ERROR, 'No Gift Certificate linked to the customer: ' + customerNumber);
    }

    var amountToRedeem = new dw.value.Money(amount, basket.getCurrencyCode());
    var redeemedAmount = new dw.value.Money(0, basket.getCurrencyCode());

    while (availableGCs.hasNext()) {
        var availableGC = availableGCs.next();
        var gcBalance = availableGC.getBalance();
        if (amountToRedeem.value > 0) {
            var gcPI;
            if (amountToRedeem.compareTo(gcBalance) > 0) {
                gcPI = basket.createGiftCertificatePaymentInstrument(availableGC.getGiftCertificateCode(), gcBalance);
                gcPI.paymentTransaction.setTransactionID(orderNo);
                GiftCertificateMgr.redeemGiftCertificate(gcPI);
                redeemedAmount = redeemedAmount.add(gcBalance);
                amountToRedeem = amountToRedeem.subtract(gcBalance);
                giftCertificateRequest.giftCertificateCode = availableGC.getGiftCertificateCode();
            } else {
                gcPI = basket.createGiftCertificatePaymentInstrument(availableGC.getGiftCertificateCode(), amountToRedeem);
                gcPI.paymentTransaction.setTransactionID(orderNo);
                GiftCertificateMgr.redeemGiftCertificate(gcPI);
                redeemedAmount = redeemedAmount.add(amountToRedeem);
                amountToRedeem = amountToRedeem.multiply(0);
                giftCertificateRequest.giftCertificateCode = availableGC.getGiftCertificateCode();
                break;
            }
        }
    }

    amountToRedeem = new dw.value.Money(amount, basket.getCurrencyCode());
    if (redeemedAmount.compareTo(amountToRedeem) !== 0) {
        return new Status(Status.ERROR, 'Redeemption Failed', 'Cannot able to redeem due to Insufficient funds in Gift Certificates.');
    }

    return new Status(Status.OK);
}


/*######################################################
# Redeems a gift certificate.
########################################################*/
function gcAuthorize(orderNumber, paymentInstrument, paymentProcessor) {
    var GiftCertificateMgr = require('dw/order/GiftCertificateMgr');
	var Transaction = require('dw/system/Transaction');
    var result = {};
	try {
		Transaction.wrap(function () {
			paymentInstrument.paymentTransaction.transactionID = orderNumber;
			paymentInstrument.paymentTransaction.paymentProcessor = paymentProcessor;
			var status = GiftCertificateMgr.redeemGiftCertificate(paymentInstrument);
			if (status.isError()) {
				result.error = true;
			} else {
				var PaymentTransaction = require('dw/order/PaymentTransaction');
				paymentInstrument.paymentTransaction.setType(PaymentTransaction.TYPE_CAPTURE);
			}
		});
	} catch (e) {
		result.error = true;
	}

    return result;
}


/*######################################################
# Links a gift certificate to venue customer number
########################################################*/
function linkGc(requestHeaders, giftCertificateRequest) {

    var collections = require('*/cartridge/scripts/util/collections');

    var customerNumber = requestHeaders.get('x-gc-redeem-customerno');
    var giftCertCode = requestHeaders.get('x-gc-code');

    if (!customerNumber || !giftCertCode) {
        return new Status(Status.ERROR, 'Required parameters are missing', 'x-gc-redeem-customerno and x-gc-code are required parameters.');
    }

    // validate gift card
    var gc = GiftCertificateMgr.getGiftCertificateByCode(giftCertCode);
    if (!gc || !gc.isEnabled() || (gc.getStatus() === gc.STATUS_PENDING)) {
        return new Status(Status.ERROR, 'Invalid Gift Certificate.');
    } else if (gc.getStatus() === gc.STATUS_REDEEMED) {
        return new Status(Status.ERROR, 'Gift Certificate already redeemed.');
    }

    // link gift certificate to customer
    if (!gc.custom.externalCustomerNumber) {
        gc.custom.externalCustomerNumber = customerNumber;
    } else {
        return new Status(Status.ERROR, 'Linking GC failed', 'Gift certificate is already linked to customer.');
    }

    // update the request with new gc code 
    giftCertificateRequest.giftCertificateCode = gc.getGiftCertificateCode();

    return new Status(Status.OK);
}

/*#########################
# Validate gift certificate
###########################*/
function validateGiftCertificate(gc) {

    var isValidCard = false;

    if (!gc || !gc.isEnabled() || (gc.getStatus() === gc.STATUS_PENDING)) {
        isValidCard = false;
    } else if (gc.getStatus() === gc.STATUS_REDEEMED) {
        isValidCard = false;
    } else {
        isValidCard = true;
    }

    return isValidCard;
}

/**
 * Sends the email to customer from SFMC when the GC is issued
 *
 * @param {dw.order.GiftCertificate} giftCertificate - Giftcertificate dw object
 */
function sendGCIssuedEmail(giftCertificate){
    var emailHelpers = require('*/cartridge/scripts/helpers/emailHelpers');
    var emailObj = {
        from: Site.current.getCustomPreferenceValue('customerServiceEmail') || 'no-reply@salesforce.com',
        to: giftCertificate.recipientEmail || '',
        type: emailHelpers.emailTypes.giftCertificateIssued
    };

    var date = new Date();
    var currentDate = date.toDateString();
    date.setFullYear(date.getFullYear() + 1);
    var expiryDate = date.toDateString();
    var designURL = 'gcImageURL' in giftCertificate.custom && giftCertificate.custom.gcImageURL || null;
    var scheduledDate = 'scheduledDate' in giftCertificate.custom && giftCertificate.custom.scheduledDate || currentDate;

    // If gift card is scheduled for coming days, expiry date will be (scheduled date + 365 days)
    if ('scheduledDate' in giftCertificate.custom && giftCertificate.custom.scheduledDate) {
        var formattedExpiryDate = new Date(giftCertificate.custom.scheduledDate);
        formattedExpiryDate.setFullYear(formattedExpiryDate.getFullYear() + 1);
        expiryDate = formattedExpiryDate.toDateString();
    }

    var context = {
        GiftCertificate: giftCertificate,
        ContactKey: giftCertificate.recipientEmail,
        date: currentDate,
        expiryDate: expiryDate,
        DesignURL: designURL,
        ScheduledDate: scheduledDate
    };

    emailHelpers.sendEmail(emailObj, null, context);
}

module.exports = {
    updateGc: updateGc,
    createNewGc: createNewGc,
    reedemGc: reedemGc,
    linkGc: linkGc,
    getGcBalance: getGcBalance,
    gcAuthorize: gcAuthorize
};
