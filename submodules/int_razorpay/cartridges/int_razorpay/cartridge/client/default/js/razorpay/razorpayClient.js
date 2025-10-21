'use strict';
var formHelpers = require('providioBase/checkout/formErrors');

var processRazorpayPayment = function (response, orderData) {
    $.ajax({
        url: orderData.navigatePlaceOrderUrl,
        type: 'post',
        dataType: 'json',
        data: {
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_signature: response.razorpay_signature
        },
        success: function (data) {
            $('body').trigger('checkout:afterOrderPlacementCall', data);

            if (data.error) {
                if (data.cartError) {
                    window.location.href = data.redirectUrl;
                } else {
                    console.log('Error during order placement razorpay.')
                }
            } else {
                var redirectForm = $('<form>', {
                    method: 'POST',
                    action: data.continueUrl
                }).appendTo(document.body);

                $('<input>', {
                    type: 'hidden',
                    name: 'orderID',
                    value: data.orderID
                }).appendTo(redirectForm);

                $('<input>', {
                    type: 'hidden',
                    name: 'orderToken',
                    value: data.orderToken
                }).appendTo(redirectForm);

                redirectForm.submit();
            }
        },
        error: function (err) {
            console.error('Order placement error:', err);
            alert('Failed to place order. Please contact support.');
            window.location.reload();
        }
    });
};

$('body').on('click', '.rzp-pay-button', function (e) {
    e.preventDefault();
    formHelpers.clearPreviousErrors('.payment-form');

    var $button = $(this);
    var createOrderUrl = $button.data('url');

    var billingAddressForm = $('#dwfrm_billing .billing-address-block :input').serialize();

    $('body').trigger('checkout:serializeBilling', {
        form: $('#dwfrm_billing .billing-address-block'),
        data: billingAddressForm,
        callback: function (data) {
            if (data) {
                billingAddressForm = data;
            }
        }
    });

    var contactInfoForm = $('#dwfrm_billing .contact-info-block :input').serialize();
    $('body').trigger('checkout:serializeBilling', {
        form: $('#dwfrm_billing .contact-info-block'),
        data: contactInfoForm,
        callback: function (data) {
            if (data) {
                contactInfoForm = data;
            }
        }
    });

    var activeTabId = $('.tab-pane.active').attr('id');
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

    var paymentForm = billingAddressForm + '&' + contactInfoForm + '&' + paymentInfoForm;

    $.ajax({
        url: createOrderUrl,
        type: 'post',
        dataType: 'json',
        data: paymentForm,
        success: function (data) {
            if (data.error) {

                if (data.fieldErrors.length) {
                    data.fieldErrors.forEach(function (error) {
                        if (Object.keys(error).length) {
                            formHelpers.loadFormErrors('.payment-form', error);
                        }
                    });
                }

                if (data.serverErrors.length) {
                    data.serverErrors.forEach(function (error) {
                        $('.error-message').show();
                        $('.error-message-text').text(error);
                        scrollAnimate($('.error-message'));
                    });
                }

                if (data.cartError) {
                    window.location.href = data.redirectUrl;
                }

                return;
            }

            var options = data.razorpayOptions;
            options.handler = function (response) {
                processRazorpayPayment(response, data);
            };

            var razorpayInstance = new Razorpay(options);
            // this is used to execute on failure of payment
            razorpayInstance.on('payment.failed', function (response) {
                console.error('Razorpay payment failed:', response);
                alert(`Payment failed: ${response.error.description}`);
            });

            razorpayInstance.open();
        },
        error: function (error) {
            console.error('Error creating Razorpay order:', error);
            alert('Failed to initiate payment. Please try again.');
        }
    });
});
