'use strict'

// Redirecting to order summary page when not receiving the response for BuyNow using for stripe.
function redirectToCheckoutSummaryPage() {
    var continueUrl = window.localStorage.getItem('stripe_pe_continueurl');
    var orderId = window.localStorage.getItem('stripe_pe_orderid');
    var orderToken = window.localStorage.getItem('stripe_pe_ordertoken');

    if (continueUrl && orderId && orderToken) {
        var form = document.createElement('form');
        form.style.display = 'none';

        document.body.appendChild(form);

        form.method = 'POST';
        form.action = continueUrl;

        var orderIdInput = document.createElement('input');
        orderIdInput.name = 'orderID';
        orderIdInput.value = orderId;
        form.appendChild(orderIdInput);

        var orderTokenInput = document.createElement('input');
        orderTokenInput.name = 'orderToken';
        orderTokenInput.value = orderToken;
        form.appendChild(orderTokenInput);

        form.submit();
    }
}

/*
* On BuyNow modal place order button click, making a call to StripePayments-CardPaymentHandleRequiresAction
  Handle the case when SFCC order is being created before making call to Stripe to create a Payment Intent and confirm the   payment
* @param {jquery} $response
*/
function handleStripeRequiresActionResponse(response) {
	if (response.error) {
        $.ajax({
            url: document.getElementById('stripeFailOrderURL').value,
            method: 'POST',
            dataType: 'json',
            data: {
                csrf_token: $('[name="csrf_token"]').val()
            }
        });
        if (response.error.message) {
            alert(response.error.message);
        }
        // refresh the page for PDP
        window.location.reload();
    } else if (response.requires_action) {
        // Use Stripe.js to handle required card action
        stripe.handleCardAction(response.payment_intent_client_secret).then(function (result) {
            if (result.error) {
                $.ajax({
                    url: document.getElementById('stripeFailOrderURL').value,
                    method: 'POST',
                    dataType: 'json',
                    data: {
                        csrf_token: $('[name="csrf_token"]').val()
                    }
                });
                alert(result.error.message);
                // refresh the page for PDP
                window.location.reload();
            } else {
                // The card action has been handled
                // The PaymentIntent can be confirmed again on the server
                $.ajax({
                    url: document.getElementById('cardPaymentHandleRequiresActionURL').value,
                    method: 'POST',
                    dataType: 'json',
                    data: {
                        csrf_token: $('[name="csrf_token"]').val()
                    }
                }).done(function (json) {
                    handleStripeRequiresActionResponse(json);
                }).fail(function (msg) {
                    $.ajax({
                        url: document.getElementById('stripeFailOrderURL').value,
                        method: 'POST',
                        dataType: 'json',
                        data: {
                            csrf_token: $('[name="csrf_token"]').val()
                        }
                    });
                    if (msg.responseJSON.redirectUrl) {
                        window.location.href = msg.responseJSON.redirectUrl;
                    } else {
                        alert(msg);
                    }
                });
            }
        });
    } else {
        redirectToCheckoutSummaryPage();
    }
}

module.exports = {
    redirectToCheckoutSummaryPage: redirectToCheckoutSummaryPage,
    handleStripeRequiresActionResponse: handleStripeRequiresActionResponse
}
