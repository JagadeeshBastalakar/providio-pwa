'use strict';

var server = require('server');
var Site = require('dw/system/Site');
var LOGGER = require('dw/system/Logger').getLogger('Avalara');
var app = require('*/cartridge/scripts/app');

// script includes
var avaTaxClient = require('*/cartridge/scripts/avaTaxClient');
var AVCert = require('*/cartridge/controllers/AVCertificates');
var calculateTaxHelper = require('*/cartridge/scripts/helpers/avatax/calculateTaxHelper');
var avLogger = require('*/avLogger');

// AvaTax setting preference
var settingsObject = JSON.parse(Site.getCurrent().getCustomPreferenceValue('ATSettings'));
var avCompanyId = settingsObject.companyId ? settingsObject.companyId : '';
var isCertCaptureEnabled = calculateTaxHelper.verifyCertCaptureEnabled();
var errormsg;
var envtype = avLogger.getServiceUrl();


/**
 * Fetches and displays details of a customer
 */
module.exports = server.get('showStorefrontCustomer', server.middleware.https, function (req, res, next) {
    var customerObject = null;

    errormsg = !isCertCaptureEnabled ? 'CertCapture is not enabled for this AvaTax account.' : (!settingsObject.exemptions ? 'Exemptions disabled by Admin' : '');
    var customerDetails = null;
    var customerPresent = false;
    var message;

    try {
        if (!!isCertCaptureEnabled) {
            var profileUuid = customer.profile.UUID.toString().trim();
            customerObject = dw.object.SystemObjectMgr.querySystemObject('Profile', 'UUID = {0}', profileUuid);
            if (!customerObject) {
                errormsg = 'No customer found.';
            } else {
                var customerCode = customerObject.customerNo;
                var result = AVCert.getCustomerDetailsFromAvatax(customerCode);

                if (!!result.success) {
                    customerDetails = result.data;
                    customerPresent = true;
                } else {
                    customerPresent = !!result.customerPresent;
                    message = result.message;
                }
                var exposureZones = AVCert.getExposureZones();
                var isExemptionEnabled = (settingsObject.exemptions && isCertCaptureEnabled) ? 'true' : 'false';

                var avtoken = avaTaxClient.createToken(avCompanyId, {
                    "customerNumber": customerCode
                });
            }
        }
    } catch (error) {
        LOGGER.warn('Error fetching customer details.' + error);
    }

    app.getView({
        customerObject: customerObject,
        errormsg: errormsg,
        customerDetails: customerDetails,
        message: message,
        customerPresent: customerPresent,
        exposureZones: exposureZones,
        token: avtoken.token,
        isExemptionEnabled: isExemptionEnabled,
        customerCode: customerCode,
        envtype: envtype
    }).render('/avatax/certificates/sfCustCertTable');
});

module.exports = server.exports();
