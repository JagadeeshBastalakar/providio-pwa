/* global stripe, stripeAccountCountry, stripeShippingOptions, elements, serviceUrl, $ */

'use strict';

var stripeOptions = [];
var betas = document.getElementById('stripePaymentMethodsInBeta').value;
if (betas) {
    stripeOptions.betas = betas.split(',');
}

var stripeApiVersion = document.getElementById('stripeApiVersion').value;
if (stripeApiVersion) {
    stripeOptions.apiVersion = stripeApiVersion;
}

var stripe = Stripe(document.getElementById('stripePublicKey').value, stripeOptions);
var elements = stripe.elements();

/**
 * get shipping address from the payment sheet
 * @return {object} - address
 */

function getShippingAddress(ev) {
    var shippingAddress = ev.shippingAddress;
    var recipient = shippingAddress.recipient;
    var firstName = '',
        lastName = '';

    if (recipient) {
        firstName = recipient;
        lastName = recipient;
        var recipientSplit = recipient.split(' ');
        if (recipientSplit.length > 1) {
            firstName = recipientSplit[0];
            lastName = recipientSplit[1];
        }
    }

    var address = {
        firstName: firstName,
        lastName: lastName,
        address1: shippingAddress.addressLine[0],
        address2: shippingAddress.addressLine[1] || '',
        city: shippingAddress.city,
        postalCode: shippingAddress.postalCode,
        stateCode: shippingAddress.region,
        countryCode: shippingAddress.country,
        phone: shippingAddress.phone
    };

    return address;
}

/**
 * Is add to cart button disabled
 * @returns {boolean} "true" in case if add to cart button disabled
 */
function isAddToCartButtonDisabled() {
    if ($('.add-to-cart-global, .add-to-cart').length) {
        var $addToCartButton = document.querySelector('.add-to-cart') || document.querySelector('.add-to-cart-global');
        return $addToCartButton.disabled;
    }
    return false;
}

/**
 * Check if PDP product price is zero
 * @returns {boolean} "true" in case if PDP product price is zero
 */
function isZeroPdpProductPrice() {
    var $productPriceSelector = document.querySelector('.price .sales .value');

    if ($productPriceSelector) {
        var price = parseInt($productPriceSelector.getAttribute('content'), 0);
        return !(price > 0);
    }

    return true;
}

/**
 * Check if we need to show or hide Payment Request Button
 */
function handlePRButton(addToCartButtonDisabled, zeroProductPrice) {
    if (addToCartButtonDisabled || zeroProductPrice) {
        $('.payment-request-button').addClass('d-none');
    } else {
        $('.payment-request-button').removeClass('d-none');
    }
}

/**
 * Init Payment Request Button
 */
function initPRB() {
    var stripeOrderAmountInput = document.getElementById('stripe_order_amount');
    var stripeOrderCurrencyInput = document.getElementById('stripe_order_currency');
    var amountToPay = parseFloat(stripeOrderAmountInput.value);
    var currencyCode = stripeOrderCurrencyInput.value && stripeOrderCurrencyInput.value.toLowerCase();
    var supportedCountries = JSON.parse(document.getElementById('stripe_supported_countries').value);
    var shippingOptions = JSON.parse(document.getElementById('stripe_shipping_options').value);
    var loadShippingMethods = document.getElementById('stripe_load_shipping_methods').value;
    var updateShippingMethod = document.getElementById('stripe_update_shipping_method').value;
    var processPayment = document.getElementById('stripe_process_payment').value;
    var clearBasket = document.getElementById('stripe_clear_basket').value;
    var isPDP = false;
    // checking if page is PDP or not
    if ($('.page').data('action') == 'Product-Show') {
        isPDP = true;
        var addToCartButtonDisabled = isAddToCartButtonDisabled();
        var zeroProductPrice = isZeroPdpProductPrice();
    }

    var paymentRequest = stripe.paymentRequest({
        country: document.getElementById('stripeAccountCountry').value,
        currency: currencyCode,
        total: {
            label: 'Order total',
            amount: amountToPay
        },
        requestPayerName: true,
        requestPayerEmail: true,
        requestPayerPhone: true,
        requestShipping: true,
        shippingOptions: shippingOptions // Shipping methods will be passed on click of PRB buttons
    });

    var prButton = elements.create('paymentRequestButton', {
        paymentRequest: paymentRequest
    });

    /**
     * Check the availability of the Payment Request API first.
     * loads the PRB (google pay or apple pay button)
     */
    paymentRequest.canMakePayment().then(function (result) {
        if (result) {
            prButton.mount('#payment-request-button');
            if (isPDP) {
                if ($('.googlepay-button-block, .express-checkout').length > 0 && !isAddToCartButtonDisabled() && !isZeroPdpProductPrice()) {
                    $('.googlepay-button-block, .express-checkout').removeClass('d-none');
                }
            } else if ($('.googlepay-button-block, .express-checkout').length > 0) {
                $('.googlepay-button-block, .express-checkout').removeClass('d-none');
            }
        } else {
            document.getElementById('payment-request-button').style.display = 'none';
        }
    });

    /**
     * this will trigger if user click Payment Request Button on PDP
     */
    if (isPDP) {
        // check eligibility to show PR Button
        handlePRButton(addToCartButtonDisabled, zeroProductPrice);

        // When user change color/size of the product on PDP
        $('body').on('product:statusUpdate', function () {
            addToCartButtonDisabled = isAddToCartButtonDisabled();
            zeroProductPrice = isZeroPdpProductPrice();
            // check eligibility to show PR Button
            handlePRButton(addToCartButtonDisabled, zeroProductPrice);
        });

        // prb click event, removing current basket and adding product to basket
        prButton.on('click', function () {
            $.ajax({
                url: clearBasket,
                type: 'POST'
            }).done(function (result) {
                if (result.success) {
                    var addToCartButton = $('button.add-to-cart-global').length ? $('button.add-to-cart-global') : $('.pdp-checkout-button').find('button.add-to-cart');
                    if (addToCartButton.length) {
                        addToCartButton.trigger('click');
                    }
                } else {
                    alert(result.error);
                }
            }).fail(function (msg) {
                alert(msg.error);
            });
        });
    }

    /**
     * this will execute on click of PRB button to load the shipping methods
     * again it will invoke if we change shipping addresses in payment sheet
     */
    paymentRequest.on('shippingaddresschange', function (ev) {
        if (!supportedCountries.includes(ev.shippingAddress.country)) {
            ev.updateWith({
                status: 'fail'
            });
        } else {
            $.ajax({
                url: loadShippingMethods,
                type: 'POST',
                data: getShippingAddress(ev)
            }).done(function (result) {
                if (!result.error) {
                    ev.updateWith({
                        status: 'success',
                        shippingOptions: result.shippingOptions,
                        total: {
                            label: 'Order total',
                            amount: parseFloat(result.orderTotal)
                        }
                    });
                } else {
                    ev.complete('fail');
                }
            });
        }
    });

    /**
     * this will execute if we change the shipping methods in payment sheet
     */
    paymentRequest.on('shippingoptionchange', function (ev) {
        $.ajax({
            url: updateShippingMethod,
            type: 'POST',
            data: {
                methodID: ev.shippingOption.id
            }
        }).done(function (result) {
            if (!result.error) {
                ev.updateWith({
                    status: 'success',
                    total: {
                        label: 'Order total',
                        amount: parseFloat(result.orderTotal)
                    }
                });
            } else {
                ev.complete('fail');
            }
        });
    });

    /**
     * this will execute if we click on pay button in payment sheet
     */
    paymentRequest.on('paymentmethod', function (ev) {
        console.log(ev);
        $.ajax({
            url: processPayment,
            type: 'POST',
            data: {
                stripePaymentData: JSON.stringify(ev)
            }
        }).done(function (result) {
            if (!result.error) {
                ev.complete('success');
                //updating the stripe_payment_method variable with CREDIT_CARD to place order for Gpay/Apple pay
                window.localStorage.setItem('stripe_payment_method', 'CREDIT_CARD');
                window.location.href = result.redirectUrl;
            } else if (result.invalidShippingAddress) {
                ev.complete('fail');
                window.location.href = result.redirectUrl;
            } else if (result.shippingAddressRestriction) {
                window.location.href = result.redirectUrl;
            } else {
                ev.complete('fail');
            }
        }).fail(function (msg) {
            ev.complete('fail');
        });
    });

    /**
     * this will execute if we close payment sheet
     */
    if (isPDP) {
        paymentRequest.on('cancel', function (ev) {
            $('.cart-delete-confirmation-btn').trigger('click');
            window.location.reload();
        });
    }
}

var prbPlaceholder = document.getElementById('payment-request-button');
if (prbPlaceholder) {
    initPRB();
}
