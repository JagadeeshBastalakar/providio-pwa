'use strict';

if (window.resources.preferences.isGooglePayEnabled) {
  let gpayProductDetail = require('./gpayProductDetail');

  module.exports = function () {
    let gpayOrderData;
    var parseGooglepaymentsclient = $('input[name=googlepaymentsclient]').val();
    if (parseGooglepaymentsclient && parseGooglepaymentsclient !== 'null') {
      let googlePaymentsClient = jQuery.parseJSON(parseGooglepaymentsclient);
      let defaultShipmentMethodID;
      let isGpayBtnClickedFromPDPORQuickView;
      /**
       * Define the version of the Google Pay API referenced when creating your
       * configuration
       *
       * @see {@link https://developers.google.com/pay/api/web/reference/request-objects#PaymentDataRequest|apiVersion in PaymentDataRequest}
       */
      const baseRequest = {
        apiVersion: 2,
        apiVersionMinor: 0
      };

      /**
       * Card networks ["AMEX", "DISCOVER", "JCB", "MASTERCARD", "VISA"] supported by your site and your gateway
       *
       * @see {@link https://developers.google.com/pay/api/web/reference/request-objects#CardParameters|CardParameters}
       * @todo confirm card networks supported by your site and gateway
       */
      const allowedCardNetworks = Object.values(googlePaymentsClient.allowedCardNetworks);
      /**
       * Card authentication methods supported by your site and your gateway
       *
       * @see {@link https://developers.google.com/pay/api/web/reference/request-objects#CardParameters|CardParameters}
       * @todo confirm your processor supports Android device tokens for your
       * supported card networks
       */
      const allowedCardAuthMethods = Object.values(googlePaymentsClient.allowedCardAuthMethods);

      /**
       * Describe your site's support for the CARD payment method and its required
       * fields
       *
       * @see {@link https://developers.google.com/pay/api/web/reference/request-objects#CardParameters|CardParameters}
       */
      const baseCardPaymentMethod = {
        type: 'CARD',
        parameters: {
          allowedAuthMethods: allowedCardAuthMethods,
          allowedCardNetworks: allowedCardNetworks,
          assuranceDetailsRequired: true
        }
      };

      /**
       * An initialized google.payments.api.PaymentsClient object or null if not yet set
       *
       * @see {@link getGooglePaymentsClient}
       */
      let paymentsClient = null;

      /**
       * Configure your site's support for payment methods supported by the Google Pay
       * API.
       *
       * Each member of allowedPaymentMethods should contain only the required fields,
       * allowing reuse of this base request when determining a viewer's ability
       * to pay and later requesting a supported payment method
       *
       * @returns {object} Google Pay API version, payment methods supported by the site
       */
      function getGoogleIsReadyToPayRequest() {
        return Object.assign({},
          baseRequest, {
            allowedPaymentMethods: [baseCardPaymentMethod]
          }
        );
      }

      /**
       * Return an active PaymentsClient or initialize
       *
       * @see {@link https://developers.google.com/pay/api/web/reference/client#PaymentsClient|PaymentsClient constructor}
       * @returns {google.payments.api.PaymentsClient} Google Pay API client
       */
      function getGooglePaymentsClient() {
        if (paymentsClient === null) {
          paymentsClient = new google.payments.api.PaymentsClient({
            environment: googlePaymentsClient.environment,
            merchantInfo: {
              merchantName: googlePaymentsClient.merchantName,
              merchantId: googlePaymentsClient.merchantAccount
            },
            paymentDataCallbacks: {
              onPaymentAuthorized: onPaymentAuthorized,
              onPaymentDataChanged: onPaymentDataChanged
            }
          });
        }
        return paymentsClient;
      }


      function onPaymentAuthorized(paymentData) {
        return new Promise(function (resolve, reject) {

          // handle the response
          processPayment(paymentData)
            .then(function () {
              resolve({
                transactionState: 'SUCCESS'
              });
            })
            .catch(function () {
              resolve({
                transactionState: 'ERROR',
                error: {
                  intent: 'PAYMENT_AUTHORIZATION',
                  message: 'Insufficient funds',
                  reason: 'PAYMENT_DATA_INVALID'
                }
              });
            });

        });
      }

      /**
       * Handles dynamic buy flow shipping address and shipping options callback intents.
       *
       * @param {object} itermediatePaymentData response from Google Pay API a shipping address or shipping option is selected in the payment sheet.
       * @see {@link https://developers.google.com/pay/api/web/reference/response-objects#IntermediatePaymentData|IntermediatePaymentData object reference}
       *
       * @see {@link https://developers.google.com/pay/api/web/reference/response-objects#PaymentDataRequestUpdate|PaymentDataRequestUpdate}
       * @returns Promise<{object}> Promise of PaymentDataRequestUpdate object to update the payment sheet.
       */
      function onPaymentDataChanged(intermediatePaymentData) {
        $.ajax({
          url: $('input[name=googlepayShipment]').val(),
          type: 'get',
          dataType: 'json',
          data: intermediatePaymentData,
          async: false,
          success: function (response) {
            try {
              gpayOrderData.shipmentsData = response.pdpOrderData.shipmentsData;
              defaultShipmentMethodID = gpayOrderData ? gpayOrderData.shipmentsData.shippingOptions.pop() : '';
            } catch (e) {
              console.log('unable to get shipment data.' + e);
            }
          },
          error: function (err) {
            console.log('error occured while getting Applicable shipping Methods');
          }
        });
        return new Promise(function (resolve, reject) {

          let shippingAddress = intermediatePaymentData.shippingAddress;
          let shippingOptionData = intermediatePaymentData.shippingOptionData;
          let paymentDataRequestUpdate = {};

          if (intermediatePaymentData.callbackTrigger == "INITIALIZE" || intermediatePaymentData.callbackTrigger == "SHIPPING_ADDRESS") {
            if (shippingAddress.administrativeArea == "NJ") {
              paymentDataRequestUpdate.error = getGoogleUnserviceableAddressError();
            } else {
              paymentDataRequestUpdate.newShippingOptionParameters = getGoogleDefaultShippingOptions();
              let selectedShippingOptionId = paymentDataRequestUpdate.newShippingOptionParameters.defaultSelectedOptionId;
              paymentDataRequestUpdate.newTransactionInfo = calculateNewTransactionInfo(selectedShippingOptionId);
            }
          } else if (intermediatePaymentData.callbackTrigger == "SHIPPING_OPTION") {
            paymentDataRequestUpdate.newTransactionInfo = calculateNewTransactionInfo(shippingOptionData.id);
          }

          resolve(paymentDataRequestUpdate);
        });
      }

      /**
       * Helper function to create a new TransactionInfo object.

       * @param string shippingOptionId respresenting the selected shipping option in the payment sheet.
       *
       * @see {@link https://developers.google.com/pay/api/web/reference/request-objects#TransactionInfo|TransactionInfo}
       * @returns {object} transaction info, suitable for use as transactionInfo property of PaymentDataRequest
       */
      function calculateNewTransactionInfo(shippingOptionId) {
        let newTransactionInfo = gpayOrderData ? (gpayOrderData.googlePaymentDataRequest && gpayOrderData.googlePaymentDataRequest.transactionInfo) : '';

        let shippingCost = getShippingCosts()[shippingOptionId];
        newTransactionInfo.displayItems.forEach(function (item, index, lineItems) {
          if (item.label == "Shipping cost") {
            lineItems.splice(index, 1);
          }
        });
        newTransactionInfo.displayItems.forEach(function (item, index, lineItems) {
          if (item.label == "Total Discount") {
            lineItems.splice(index, 1);
          }
        });

        newTransactionInfo.displayItems.push({
          type: "LINE_ITEM",
          label: "Shipping cost",
          price: shippingCost,
          status: "FINAL"
        });

        if (parseFloat(gpayOrderData.shipmentsData.totalDiscount) > 0) {
          newTransactionInfo.displayItems.push({
            label: 'Total Discount',
            price: '-' + gpayOrderData.shipmentsData.totalDiscount,
            type: 'LINE_ITEM'
          });
        }

        newTransactionInfo.totalPrice = gpayOrderData.shipmentsData.grandTotalValue;
        return newTransactionInfo;
      }

      /**
       * Initialize Google PaymentsClient after Google-hosted JavaScript has loaded
       *
       * Display a Google Pay payment button after confirmation of the viewer's
       * ability to pay.
       */
      function initializeGooglepayButton() {
        onGooglePayLoaded();
      }
      // condition to add gpay button on mini cart
      if ($('.popover-bottom').hasClass('show') && $('.popover-bottom').closest('div.minicart').length) {
        initializeGooglepayButton();
      } else if ($('#quickViewModal').hasClass('show')) {
        initializeGooglepayButton();
      } else {
        $(document).ready(function () {
          setTimeout(function () {
            initializeGooglepayButton();
          }, 500)

        });
      }

      $('body').on('click', '.custom-gpay-button', function () {
        onGooglePaymentButtonClicked($(this));
      });

      function onGooglePayLoaded() {
        const paymentsClient = getGooglePaymentsClient();
        paymentsClient.isReadyToPay(getGoogleIsReadyToPayRequest())
          .then(function (response) {
            if (response.result) {
              addGooglePayButton(paymentsClient);
            }
          })
          .catch(function (err) {
            // show error in developer console for debugging
            console.error(err);
          });
      }

      /**
       * Add a Google Pay purchase button alongside an existing checkout button
       *
       * @see {@link https://developers.google.com/pay/api/web/reference/request-objects#ButtonOptions|Button options}
       * @see {@link https://developers.google.com/pay/api/web/guides/brand-guidelines|Google Pay brand guidelines}
       */
      function addGooglePayButton(paymentsClient) {
        //const paymentsClient = getGooglePaymentsClient();
        const button =
          paymentsClient.createButton({
            buttonType: 'plain',
            buttonSizeMode: 'fill',
            onClick: onGooglePaymentButtonClicked,
            allowedPaymentMethods: [baseCardPaymentMethod]
          });
        if ($('.page').data('action') == 'Product-Show' && !$('.popover-bottom').hasClass('show') || $('#quickViewModal').hasClass('show')) {
          if (!$('#googlepay-button-product .gpay-button').length > 0) {
            document.getElementById('googlepay-button-product').appendChild(button); //to add GPay button on PDP / Quick View.

            // To Append Custom GPay Button for productSet.
            if ($('.addGPayBtnToProductSet').length) {
              $('.googlepay-container').each(function () {
                $($(this).find('#googlepay-button-product')).children().length ? '' :
                  $($(this).find('#googlepay-button-product')).append('<div class="custom-gpay-button"></div>');
              });
            }

          }
          $('.cart-and-ipay').removeClass('d-none');
        } else {
          document.getElementById('googlepay-button-checkout').appendChild(button); //to add GPay button on cart / mini cart.
        }
      }

      /**
       * Provide a key value store for shippping options.
       */
      function getShippingCosts() {
        return gpayOrderData.shipmentsData.shipmentCost
      }

      /**
       * Provide Google Pay API with shipping options and a default selected shipping option.
       *
       * @see {@link https://developers.google.com/pay/api/web/reference/request-objects#ShippingOptionParameters|ShippingOptionParameters}
       * @returns {object} shipping option parameters, suitable for use as shippingOptionParameters property of PaymentDataRequest
       */
      function getGoogleDefaultShippingOptions() {

        return {
          defaultSelectedOptionId: defaultShipmentMethodID,
          shippingOptions: gpayOrderData.shipmentsData.shippingOptions
        };
      }

      /**
       * Provide Google Pay API with a payment data error.
       *
       * @see {@link https://developers.google.com/pay/api/web/reference/response-objects#PaymentDataError|PaymentDataError}
       * @returns {object} payment data error, suitable for use as error property of PaymentDataRequestUpdate
       */
      function getGoogleUnserviceableAddressError() {
        return {
          reason: "SHIPPING_ADDRESS_UNSERVICEABLE",
          message: "Cannot ship to the selected address",
          intent: "SHIPPING_ADDRESS"
        };
      }

      //
      function displayErrorMsg(msg) {
        var errorHtml = '<div class="alert alert-danger alert-dismissible valid-cart-error gpay-error ' +
          'fade show" role="alert">' +
          '<button type="button" class="close" data-dismiss="alert" aria-label="Close">' +
          '<span aria-hidden="true">&times;</span>' +
          '</button>' + msg + '</div>';

        if ($('#quickViewModal').length > 0) {
          if ($('#quickViewModal .gpay-error').length > 0) {
            $('#quickViewModal .gpay-error').remove();
          }
          $('#quickViewModal').append(errorHtml);
        } else if ($('.minicart .popover-bottom').length > 0) {
          if ($('.minicart .popover-bottom .gpay-error').length > 0) {
            $('.minicart .popover-bottom .gpay-error').remove();
          }
          $('.minicart .popover-bottom').append(errorHtml);
        } else {
          if ($('#maincontent .gpay-error').length > 0) {
            $('#maincontent .gpay-error').remove();
          }
          $('#maincontent').append(errorHtml);
        }
        setTimeout(function () {
          $('.gpay-error .close').trigger('click');
        }, 3000);
      }

      /**
       * Show Google Pay payment sheet when Google Pay payment button is clicked
       */
      function onGooglePaymentButtonClicked(gPayBtnEle) {
        gPayBtnEle = gPayBtnEle.currentTarget ? $(gPayBtnEle.currentTarget) : gPayBtnEle;
        if (gPayBtnEle.closest('div[data-isproductavailable]').attr('data-isproductavailable') == 'false') {
          if (gPayBtnEle.parent().find('div.error-msg').length <= 0) {
            var errorHtml = '<div class="error-msg">' + 'Product is not available / invalid.' + '</div>';
            gPayBtnEle.parent().append(errorHtml);
          }
        } else {
          var addToCartResponse;

          if ($('#quickViewModal').hasClass('show')) {
            $('#quickViewModal .modal-content').spinner().start();
          } else {
            $.spinner().start();
          }

          setTimeout(function () {
            // get order data when GPay button is clicked from PDP / QuickView.
            if ($('.page').data('action') == 'Product-Show' && !$('.popover-bottom').hasClass('show') || $('#quickViewModal').hasClass('show')) {
              isGpayBtnClickedFromPDPORQuickView = true;
              // To set the gPayBtnEle value as ATC Global helps to fetch all child products of a product set.
              gPayBtnEle = $(gPayBtnEle).closest('.addGPayBtnToProductSet').hasClass('addGPayBtnToProductSet') ? $('.add-to-cart-global') : gPayBtnEle;
              addToCartResponse = gpayProductDetail.addToCart(true, gPayBtnEle);
              if (!addToCartResponse.error) {

                gpayOrderData = addToCartResponse.pdpOrderData;
                defaultShipmentMethodID = gpayOrderData ? gpayOrderData.shipmentsData.shippingOptions.pop() : '';

                const paymentDataRequest = addToCartResponse.pdpOrderData.googlePaymentDataRequest;
                paymentDataRequest.transactionInfo = gpayOrderData ? (gpayOrderData.googlePaymentDataRequest && gpayOrderData.googlePaymentDataRequest.transactionInfo) : '';

                const paymentsClient = getGooglePaymentsClient();
                paymentsClient.loadPaymentData(paymentDataRequest)
                  .then(function (param) {})
                  .catch(function (e) {
                    $.spinner().stop();
                    if (e.statusCode == 'CANCELED') {
                      if (e.message == 'Another PaymentRequest UI is already showing in a different tab or window.') {
                        displayErrorMsg(e.message);
                      }
                      gpayProductDetail.addProductsBackToCart(addToCartResponse.addProductsToCartURL);
                    }
                  });
              } else if (addToCartResponse.error && addToCartResponse.msg) { // throws an error for non-valid product.
                gpayProductDetail.addProductsBackToCart(addToCartResponse.addProductsToCartURL);
                gPayBtnEle.parent().find('div.error-msg').remove();
                $.spinner().stop();
                var errorHtml = '<div class="error-msg">' + 'Product is not available / invalid.' + '</div>';
                gPayBtnEle.parent().append(errorHtml);
              }
            }
            // get order data when GPay button is clicked from Mini Cart/ Cart.
            else {
              isGpayBtnClickedFromPDPORQuickView = false;
              $.ajax({
                url: $('#googlepay-request').data('googleorderinfourl'),
                type: 'get',
                dataType: 'json',
                async: false,
                success: function (response) {
                  try {
                    gpayOrderData = response;
                  } catch (e) {
                    console.log('unable to get order data.' + e);
                  }
                },
                error: function (err) {}
              });

              defaultShipmentMethodID = gpayOrderData ? gpayOrderData.shipmentsData.shippingOptions.pop() : '';

              const paymentDataRequest = gpayOrderData.googlePaymentDataRequest;
              paymentDataRequest.transactionInfo = gpayOrderData ? (gpayOrderData.googlePaymentDataRequest && gpayOrderData.googlePaymentDataRequest.transactionInfo) : '';

              const paymentsClient = getGooglePaymentsClient();
              $.spinner().stop();
              paymentsClient.loadPaymentData(paymentDataRequest)
                .catch(function (e) {
                  $.spinner().stop();
                  if (e.statusCode == 'CANCELED') {
                    if (e.message == 'Another PaymentRequest UI is already showing in a different tab or window.') {
                      displayErrorMsg(e.message);
                    }
                  }
                });
            }
          }, 100)
        }
      }
      /**
       * Process payment data returned by the Google Pay API
       *
       * @param {object} paymentData response from Google Pay API after user approves payment
       * @see {@link https://developers.google.com/pay/api/web/reference/response-objects#PaymentData|PaymentData object reference}
       */
      function processPayment(paymentData) {
        return new Promise(function (resolve, reject) {
          $.spinner().start();
          setTimeout(function () {
            resolve({});
            //service call to get successful athuorization response.
            // place order in SFCC.
            $.ajax({
              url: $('#googlepay-request').data('placeorderurl'),
              type: 'post',
              dataType: 'json',
              data: {
                isGpayBtnClickedFromPDPORQuickView: isGpayBtnClickedFromPDPORQuickView,
                paymentData: paymentData
              },
              success: function (placeOrderdata) {
                if (!placeOrderdata.error) {
                  var separator = placeOrderdata.continueUrl.indexOf('?') !== -1 ? '&' : '?';
                  var confirmUrl = placeOrderdata.continueUrl + separator + 'ID=' + placeOrderdata.orderID;

                  window.location.href = confirmUrl;
                  $.spinner().stop();
                } else {
                  displayErrorMsg(placeOrderdata.errorMessage);
                }
              },
              error: function (err) {
                $.spinner().stop();
                console.log('error in placing order.' + err.message);
              }
            });
          }, 500);
        });
      }
    }
  }
}