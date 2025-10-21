'use strict'

var DropinAccountModel = require('../models/dropinAccountModel');
var ErrorHandlingBaseModel = require('../errorhandler/errorHandlingBaseModel');

// Helpers
var dropinHelper = require('../helpers/dropInHelper');
var dropinAccountHelper = require('../helpers/dropinAccountHelper');

/**
 * Initiates all necessary drop-in components 
 */
 function init() {
    // Variables needed for creation of "DropinAccountModel" instance
    var $dropinContainer = document.querySelector('.js-dropin-account-step #dropin-container');
    var $addCardButton = document.querySelector('.js_dropin-addCard-btn');
    var paymentMethodsConfigurations = dropinHelper.getBraintreeConfigs($dropinContainer);
    var dropinConfigs = paymentMethodsConfigurations.dropinConfigs;
    var errorHandlingBaseModelInstance = new ErrorHandlingBaseModel(dropinConfigs.errorMessages);
    var DropInAccountModelInstance = new DropinAccountModel(
        errorHandlingBaseModelInstance,
        $addCardButton,
        $dropinContainer,
        paymentMethodsConfigurations
    );

    DropInAccountModelInstance.initDropIn()
        .then(function() {
            dropinAccountHelper.handlePaymentOptionsInDropin(paymentMethodsConfigurations);
            dropinAccountHelper.removeMethodsLabelFromDropin();
            dropinAccountHelper.createDropinMainLabel(dropinConfigs);
            dropinAccountHelper.modifyDropinLabels(dropinConfigs);
            dropinAccountHelper.removeBraintreeMethodCheckContainers();
        })
        .catch(function(error) {
            errorHandlingBaseModelInstance.showErrorByObject(error);
        })
}

module.exports = {
    init
}