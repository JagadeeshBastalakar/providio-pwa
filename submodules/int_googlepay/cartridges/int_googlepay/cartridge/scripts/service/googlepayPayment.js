'use strict';

function googlepayRequestData(orderNumber, basket, data, merchantAccount){
    var URLUtils = require('dw/web/URLUtils');

    return {
         "amount": {
           "currency": basket.currencyCode,
           "value": basket.totalGrossPrice.value * 100
         },
         "reference": orderNumber,
         "paymentMethod": {
           "type": "googlepay",
           "googlePayToken": data['paymentData[paymentMethodData][tokenizationData][token]'],
         },
         "browserInfo":{
          "userAgent":"Mozilla\/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit\/537.36 (KHTML, like Gecko) Chrome\/70.0.3538.110 Safari\/537.36",
          "acceptHeader":"text\/html,application\/xhtml+xml,application\/xml;q=0.9,image\/webp,image\/apng,*\/*;q=0.8",
          "language": request.httpLocale,
          "colorDepth":24,
          "screenHeight":723,
          "screenWidth":1536,
          "timeZoneOffset":0,
          "javaEnabled":true
       },
         "returnUrl": URLUtils.abs('Checkout-GooglepayPaymentResponse').toString(),
         "merchantAccount": merchantAccount
       };
 }

function googlepayPaymentRequest(reqData) {
    //service call
    var Site = require('dw/system/Site');
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');

    const LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
    var serviceName = 'adyen.googlepay.payment.' + Site.getCurrent().ID;
    var googlePayService = LocalServiceRegistry.createService(serviceName, {
        createRequest: function (svc, params) {
            svc.addHeader('X-API-Key', corePreferences.getPreference('Adyen_API_Key'));
            svc.addHeader('Content-Type', 'application/json');
            return JSON.stringify(params);
        },
        parseResponse: function (svc, response) {
            return JSON.parse(response.text);
        },
        filterLogMessage: function (msg) {
          return msg;
        }
    });
  return googlePayService.call(reqData);
}

module.exports = {
    googlepayPaymentRequest: googlepayPaymentRequest,
    googlepayRequestData: googlepayRequestData,
};