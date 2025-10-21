/**
 * Description of the Controller and the logic it provides
 *
 * @module  controllers/CheckoutServices
 */

'use strict';

var server = require('server');
var LOGGER = require('dw/system/Logger').getLogger('Avalara');
var avLogger = require('*/avLogger');
var Site = require('dw/system/Site');

// script includes
var avaTaxClient = require('*/cartridge/scripts/avaTaxClient');
var AVCert = require('*/cartridge/controllers/AVCertificates');
var calculateTaxHelper = require('*/cartridge/scripts/helpers/avatax/calculateTaxHelper');

// AvaTax setting preference
var settingsObject = JSON.parse(Site.getCurrent().getCustomPreferenceValue('ATSettings'));
var avCompanyId = settingsObject.companyId ? settingsObject.companyId : '';
var isExemptionEnabled = false;
var envtype = avLogger.getServiceUrl();
var errormsg = '';
var isCertCaptureEnabled = calculateTaxHelper.verifyCertCaptureEnabled();

server.extend(module.superModule);

server.append(
    'Begin',
    server.middleware.https,
    function (req, res, next) {
        var resData = res.getViewData();

        if (resData && !resData.error) {
            try {
                if (customer && customer.profile) {
                    if (isCertCaptureEnabled && settingsObject.exemptions) {
                        isExemptionEnabled = true;
                        var customerCode = customer.profile.customerNo;

                        var exposureZones = AVCert.getExposureZones();
                        var avtoken = avaTaxClient.createToken(avCompanyId, {
                            customerNumber: customerCode
                        });

                        res.render('checkout/checkout', {
                            exposureZones: exposureZones, isExemptionEnabled: isExemptionEnabled, token: avtoken.token, envtype: envtype, customerCode: customerCode
                        });
                    } else {
                        errormsg = 'Storefront exemptions disabled by Admin.';
                    }
                } else {
                    errormsg = 'Sales tax certificate is not available for the guest users.';
                }
                res.render('checkout/checkout', {
                    errormsg: errormsg, isExemptionEnabled: isExemptionEnabled
                });
            } catch (e) {
                LOGGER.warn('AvaTax | There was an error in fetching exemption details for customer checkout. File - Checkout.js | ' + e.message);
            }
        } else {
            var message = resData ? (resData.error ? 'Storefront Error Message: ' + resData.errorMessage : '') : '';
            LOGGER.warn('AvaTax | File - Checkout.js | ' + message);
        }
        return next();
    }
);

module.exports = server.exports();
