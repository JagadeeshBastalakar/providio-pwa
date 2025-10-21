'use strict';
var account = module.superModule;
var URLUtils = require('dw/web/URLUtils');
var Resource = require('dw/web/Resource');

var {
    isPaymentMethodRemoveAllowed
} = require('~/cartridge/scripts/braintree/helpers/customerHelper');

account.getCustomerPaymentInstruments = function (userPaymentInstruments) {
    var result = null;
    var paymentInstruments = userPaymentInstruments.toArray().map(function (paymentInstrument) {
        if (paymentInstrument.custom.braintreePaypalAccountEmail) {
            result = {
                email: paymentInstrument.custom.braintreePaypalAccountEmail,
                address: paymentInstrument.custom.braintreePaypalAccountAddresses,
                UUID: paymentInstrument.UUID,
                isDefault: paymentInstrument.custom.braintreeDefaultCard
            };
        } else if (paymentInstrument.custom.braintreeVenmoUserId) {
            result = {
                userID: paymentInstrument.custom.braintreeVenmoUserId,
                UUID: paymentInstrument.UUID,
                isDefault: paymentInstrument.custom.braintreeDefaultCard,
                isRemoveAllowed: isPaymentMethodRemoveAllowed(paymentInstrument),
                errorMesages: {
                    removeIsNotAllowed: Resource.msg('braintree.error.account.PAYMENT_METHOD_REMOVAL_IS_NOT_ALLOWED', 'locale', null)
                }
            };
        } else {
            result = {
                creditCardHolder: paymentInstrument.creditCardHolder,
                maskedCreditCardNumber: paymentInstrument.maskedCreditCardNumber,
                creditCardType: paymentInstrument.creditCardType,
                creditCardExpirationMonth: paymentInstrument.creditCardExpirationMonth,
                creditCardExpirationYear: paymentInstrument.creditCardExpirationYear,
                UUID: paymentInstrument.UUID,
                isDefault: paymentInstrument.custom.braintreeDefaultCard,
                braintreeIsCard: true,
                creditCardNumberLastDigits: paymentInstrument.creditCardNumberLastDigits,
                creationDate: paymentInstrument.creationDate,
                paymentMethod: paymentInstrument.paymentMethod,
                isRemoveAllowed: isPaymentMethodRemoveAllowed(paymentInstrument),
                errorMesages: {
                    removeIsNotAllowed: Resource.msg('braintree.error.account.PAYMENT_METHOD_REMOVAL_IS_NOT_ALLOWED', 'locale', null)
                }
            };
            result.cardTypeImage = {
                src: URLUtils.staticURL('/images/' +
                    paymentInstrument.creditCardType.toLowerCase().replace(/\s/g, '') +
                    '-dark.svg'),
                alt: paymentInstrument.creditCardType
            };
        }

        return result;
    });

    return paymentInstruments;
};

module.exports = account;
