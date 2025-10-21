'use strict';

var DropinBaseModel = require('../models/dropinBaseModel');
var ErrorHandlingCheckoutModel = require('../errorhandler/errorHandlingCheckoutModel');

// Helpers
var dropInHelper = require('../helpers/dropInHelper');
var loaderInstance = require('../helpers/loaderHelper');

/**
 * Initiates all necessary drop-in components 
 */
function init() {
    // Variables needed for creation of "DropinBaseModel" instance
    var $submitPaymentButton = document.querySelector('.js_dropin-checkout-submit-btn');
    var $addCardButton = document.querySelector('.js_dropin-addCard-btn');
    var $dropinContainer = document.querySelector('.js-dropin-checkout-page-billing-step #dropin-container');
    var $totalAmountElement = document.querySelector('.grand-total-sum');
    var dropinLoader = loaderInstance(document.querySelector('.js_braintreeDropinLoader'));
    var paymentMethodsConfigurations = dropInHelper.getBraintreeConfigs($dropinContainer);
    var dropinConfigs = paymentMethodsConfigurations.dropinConfigs;
    var errorHandlingCheckoutModelInstance = new ErrorHandlingCheckoutModel(dropinConfigs.errorMessages);
    var DropInModelInstance = new DropinBaseModel(
        dropinLoader,
        $totalAmountElement,
        errorHandlingCheckoutModelInstance,
        $submitPaymentButton,
        $addCardButton,
        $dropinContainer,
        paymentMethodsConfigurations
    );

    if (!dropinConfigs.isApplePayEnabledInDropIn || !window.ApplePaySession) {
        DropInModelInstance.initDropIn();
    } else {
        // Inits applePayInstance in order fill drop in component with Apple pay
        DropInModelInstance.createApplePayInstance()
            .then(function(apInstance) {
                DropInModelInstance.initApplePayInstance(apInstance);
                
                return DropInModelInstance.initDropIn();
            })
            .catch(function(error) {
                errorHandlingCheckoutModelInstance.showErrorByObject(error);
            })
    }
}

module.exports = {
    init
};
