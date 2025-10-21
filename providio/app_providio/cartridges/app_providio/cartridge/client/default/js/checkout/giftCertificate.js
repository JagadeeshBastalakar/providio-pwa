var cleave = require('base/components/cleave');
/**
 * Checks if user has entered gift certificate or not.
 * @return {boolean} true/false
 */
var validateGiftCert = function () {
	var elm = $('.giftCertCode');
	if (elm.length === 0 || elm.val().length === 0) {
		var errorMessage = $('.gift-cert-wrapper').data('missing-error');
		$('#giftCertInvalidMessage').html(errorMessage);
		$('.balance.error').addClass('d-none');
		elm.addClass('is-invalid');
		return true;
	}

	$('#giftCertInvalidMessage').html('');
	$('.balance.error').removeClass('d-none');
	elm.removeClass('is-invalid');
	return false;
};

/**
 * Function used to disable the other payment tabs if complete payment
 * is done via Gift Certificate
 */
 var disableNonGCTabs = function (data) {
	const orderIsPaid = data.order.orderIsPaid;
	if(orderIsPaid){
		$('.js-payment-options').addClass('d-none');
		$('.promo-code-btn').data('removecoupon', true);
		// Removing the active class from the credit card tab when order is paid by GC
		if ($('.CREDIT_CARD-content').hasClass('active')) {
		    $('.CREDIT_CARD-content').removeClass('active');
		} else if ($('.credit-card-content').hasClass('active')) {
		    $('.credit-card-content').removeClass('active');
		}
		$('.gift-cert-tab').addClass('active');
	}
 };


module.exports = {
	addGiftCertToBasket: function () {
		$('body').on('click', '.submit-giftCert', function (e) {
			e.preventDefault();
			if (validateGiftCert()) {
				return false;
			}

			var billingAddressForm = $('#dwfrm_billing .billing-address-block :input,#dwfrm_billing .gift-cert-form :input').serialize();

			$('body').trigger('checkout:serializeBilling', {
				form: $('#dwfrm_billing .billing-address-block, #dwfrm_billing .gift-cert-form'),
				data: billingAddressForm,
				callback: function (data) {
					if (data) {
						billingAddressForm = data;
					}
				}
			});


			var activeTabId = $('.tab-pane.giftcert').attr('id');
			var paymentInfoSelector = '#dwfrm_billing .' + activeTabId + ' .payment-form-fields :input';
			var paymentInfoForm = $(paymentInfoSelector).serialize();

			$('body').trigger('checkout:serializeBilling', {
				form: $(paymentInfoSelector),
				data: paymentInfoForm,
				callback: function (data) {
					if (data) {
						paymentInfoForm = data;
					}
				}
			});

			var paymentForm = billingAddressForm + '&' + paymentInfoForm;
			var $balance = $('.balance');
			$.ajax({
				url: $(this).data('url'),
				type: 'post',
				dataType: 'json',
				data: paymentForm,
				success: function (data) {
					if (data.error) {
						if (data.redirectUrl) {
							window.location.href = data.redirectUrl;
						} else if (data.errorMessage) {
							$balance.html(data.errorMessage).removeClass('success').addClass('error');
							return;
						}
					} else {
						/* Adyen changes for the gift certificate to change the payment method*/
						if (window.resources.preferences.paymentProvider === "adyen") {
                            if (data.order.orderIsPaid) {
                                $('#selectedPaymentOption').val('GIFT_CERTIFICATE');
                            } else {
                                $('#selectedPaymentOption').val($('.payment-options .nav-item .active').parent().attr('data-method-id'));
                            }
                        }
						$('#gift-cert-tab').replaceWith(data.renderedGiftCertHtml);
						$('.gift-certificate-total').text('-' + data.order.gcPaymentInstrument.formattedTotal);
						if (data.order.gcPaymentInstrument.total > 0) {
							$('.gift-certificate').removeClass("d-none");
						} else {
							$('.gift-certificate').addClass("d-none");
						}
						$('.grand-total-sum').text(data.order.totals.grandTotal);
						disableNonGCTabs(data);
					}
				},
				error: function (err) {
					// enable the next:Place Order button here
					$('body').trigger('checkout:enableButton', '.next-step-button button');
					if (err.responseJSON && err.responseJSON.redirectUrl) {
						window.location.href = err.responseJSON.redirectUrl;
					}
				}
			});

			return false;
		});
	},
	checkBalance: function () {
		$('body').on('click', '.check-balance', function (e) {
			e.preventDefault();
			if (validateGiftCert()) {
				return false;
			}

			var giftCertCode = $('.giftCertCode').val();
			var $balance = $('.balance');
			var url = $(this).data('url');

			$.ajax({
				url: url,
				type: 'get',
				dataType: 'json',
				data: { giftCertCode: giftCertCode },
				success: function (data) {
					if (!data.giftCertificate) {
						$balance.html(data.error).removeClass('success').addClass('error');
						return;
					}
					$balance.html(data.giftCertificate.balance).removeClass('error').addClass('success');
					//to disappear error message after 10 sec
					setTimeout(function () {
						$balance.html('').removeClass('success').addClass('error');
                    }, 10000);
				}
			});
			$('.giftCertCode').val('');
			return false;
		});
	},
	deleteGiftCert: function () {
		$('body').on('click', '.giftcert-pi .remove', function (e) {
			e.preventDefault();
			var url = $(this).attr('href');
			var $balance = $('.balance');
			$.ajax({
				url: url,
				type: 'get',
				dataType: 'json',
				success: function (data) {
					if (data.error) {
						$balance.html(data.errorMessage).removeClass('success').addClass('error');
					} else {
						$('#gift-cert-tab').replaceWith(data.renderedGiftCertHtml);
						$('.gift-certificate-total').text('-' + data.order.gcPaymentInstrument.formattedTotal);
						$('.grand-total-sum').text(data.order.totals.grandTotal);
						window.location.reload();
					}
				}
			});
		});
	},
	updatePaymentMethodId: function () {
		$('body').on('click', '.nav-tabs li', function () {
			var method = $(this).data('method-id');
			$('.payment-information').attr('data-payment-method-id', method);
			$('.payment-information').data('payment-method-id', method);
		});
	}
};
