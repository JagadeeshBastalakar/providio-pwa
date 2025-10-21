/* eslint-disable no-undef */
// eslint-disable-next-line no-unused-vars
var baseDetail = require('../checkout/giftCertificate');
/**
 * Checks if user has entered gift certificate or not.
 * @return {boolean} true/false
 */
var validateGiftCert = function () {
    var elm = $('.giftCardCode');
    if (elm.length === 0 || elm.val().length === 0) {
        $('.balance-card').html('');
        elm.removeClass('is-invalid');
        var errorMessage = $('.gift-card-wrapper').data('missing-error');
        $('#giftCardInvalidMessage').html(errorMessage);
        elm.addClass('is-invalid');
        return true;
    }

    $('#giftCardInvalidMessage').html('');
    elm.removeClass('is-invalid');
    return false;
};


module.exports = {
    checkBalance: baseDetail.checkBalance,
    addGiftCertToBasket: function () {
        $('.gift-card-wrapper').find('.giftCardCode').val('');
        // eslint-disable-next-line consistent-return
        $('body').on('click', '.giftCert-redeem', function (e) {
            e.preventDefault();
            if (validateGiftCert()) {
                return false;
            }
            var paymentInfoSelector = '.payment-form-fields :input';
            var paymentInfoForm = $(paymentInfoSelector).serialize();
            var $balance = $('.balance-card');
            var localeCurrencyCode = $(this).data('currencycode');
            $.ajax({
                url: $(this).data('url'),
                type: 'post',
                dataType: 'json',
                data: paymentInfoForm,
                success: function (data) {
                    if (data.error) {
                        if (data.redirectUrl) {
                            window.location.href = data.redirectUrl;
                        } else if (data.errorMessage) {
                            $balance.html(data.errorMessage).removeClass('success').addClass('error');
                            return;
                        }
                        $('.gift-card-redeem').find('input,textarea').val('');
                    } else {
                        $balance.html(data.message).removeClass('error').addClass('success');
                        $('.gift-card-redeem').find('input,textarea').val('');
                        $('body').find('.balAmount').text(localeCurrencyCode + data.gcBalance);
                        $('body').find('.gctotal').text(localeCurrencyCode + data.gcBalance);
                        $('.gift-card-wrapper').find('.giftCardCode').val('');
                    }
                    $('.gift-card-wrapper').find('input[name$="csrf_token"]').val(data.csrf_token);
                }
            });
        });
    }
};

