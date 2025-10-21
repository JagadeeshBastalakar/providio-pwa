'use strict';

// DW Imports
var dwsystem = require('dw/system');
// Script imports
var app = require('~/cartridge/scripts/app');
var guard = require('~/cartridge/scripts/guard');
var avaTaxClient = require('*/cartridge/scripts/avaTaxClient');
var LOGGER = require('dw/system/Logger').getLogger('Avalara');
var avLogger = require('*/avLogger');
var r = require('~/cartridge/scripts/util/Response');
var settingsObject = JSON.parse(dwsystem.Site.getCurrent().getCustomPreferenceValue('ATSettings'));
var isCertCaptureEnabled = verifyCertCaptureEnabled();
var errormsg = '';

// HTTP Parameters
var params = request.httpParameterMap;
var envtype = avLogger.getServiceUrl();

/**
 * Displays the Certificates landing page
 */
function start() {
    var currentMenuItemId = params.CurrentMenuItemId.value;
    var menuname = params.menuname.value;
    var mainmenuname = params.mainmenuname.value;

    session.privacy.currentMenuItemId = currentMenuItemId;
    session.privacy.menuname = menuname;
    session.privacy.mainmenuname = mainmenuname;

    var moduleTitle = 'Manage Exemption Certificates';

    errormsg = !isCertCaptureEnabled ? 'CertCapture is not enabled for this AvaTax account. Please ensure AvaTax credentials configured under AvaTax Settings are correct. Please contact Avalara for help.' : '';

    var viewObj = {
        CurrentMenuItemId: currentMenuItemId,
        menuname: menuname,
        mainmenuname: mainmenuname,
        moduleTitle: moduleTitle,
        settings: settingsObject,
        isCertCaptureEnabled: isCertCaptureEnabled,
        errormsg: errormsg
    };

    app.getView(viewObj).render('/avatax/certificates/certlandingpage');
}

/**
 * Fetches and displays details of a customer
 */
function showAllCustomers() {
    var currentMenuItemId = params.CurrentMenuItemId.value;
    var menuname = params.menuname.value;
    var mainmenuname = params.mainmenuname.value;

    var moduleTitle = 'Manage Certificates of Existing Customers';

    session.privacy.currentMenuItemId = currentMenuItemId;
    session.privacy.menuname = menuname;
    session.privacy.mainmenuname = mainmenuname;

    var customersIterator = null;
    var customersArray = [];
    try {
        errormsg = !isCertCaptureEnabled ? 'CertCapture is not enabled for this AvaTax account. Please ensure AvaTax credentials configured under AvaTax Settings are correct. Please contact Avalara for help.' : '';
        if (!!isCertCaptureEnabled) {
            customersIterator = dw.object.SystemObjectMgr.querySystemObjects('Profile', '', 'creationDate desc', '');
            customersArray = customersIterator.asList().toArray();
        }
    } catch (error) {
        LOGGER.warn('Error fetching customers.' + error);
    }

    app.getView({
        CurrentMenuItemId: currentMenuItemId,
        menuname: menuname,
        mainmenuname: mainmenuname,
        moduleTitle: moduleTitle,
        customersList: customersArray,
        errormsg: errormsg
    }).render('/avatax/certificates/avcustomerslist');
}

/**
 * Fetches and displays details of a customer
 */
function showCustomer() {
    var currentMenuItemId = params.CurrentMenuItemId.value;
    var menuname = params.menuname.value;
    var mainmenuname = params.mainmenuname.value;

    session.privacy.currentMenuItemId = currentMenuItemId;
    session.privacy.menuname = menuname;
    session.privacy.mainmenuname = mainmenuname;

    var customerObject = null;

    errormsg = !isCertCaptureEnabled ? 'CertCapture is not enabled for this AvaTax account. Please ensure AvaTax credentials configured under AvaTax Settings are correct. Please contact Avalara for help.' : '';
    var customerDetails = null;
    var customerPresent = false;
    var message;

    try {
        if (!!isCertCaptureEnabled) {
            var profileUuid = params.uuid.value.toString().trim();
            customerObject = dw.object.SystemObjectMgr.querySystemObject('Profile', 'UUID = {0}', profileUuid);
            if (!customerObject) {
                errormsg = 'No customer found.';
            } else {
                var customerCode = customerObject.customerNo;
                /****************/
                var result = getCustomerDetailsFromAvatax(customerCode);
                if (!!result.success) {
                    customerDetails = result.data;
                    customerPresent = true;
                } else {
                    customerPresent = !!result.customerPresent;
                    message = result.message;
                }
            }
        }
    } catch (error) {
        LOGGER.warn('Error fetching customer details.' + error);
    }

    app.getView({
        CurrentMenuItemId: currentMenuItemId,
        menuname: menuname,
        mainmenuname: mainmenuname,
        customerObject: customerObject,
        errormsg: errormsg,
        customerDetails: customerDetails,
        message: message,
        customerPresent: customerPresent,
        customerCode: customerCode,
        envtype: envtype
    }).render('/avatax/certificates/avcustomerdetails');
}

/**
 * Fetches all certificates linked to a customer.
 */
function getCustomerDetailsFromAvatax(customerCode) {
    var result = {};
    let message = '';
    var customerPresent = true;
    try {
        var companyId = settingsObject.companyId;
        if (!companyId) {
            message = "Couldn't figure out company ID. Please ensure Company Code is configured in AvaTax Settings.";
            result = {
                success: false,
                message: message
            };
            return result;
        }
        var svcResponse = avaTaxClient.getCustomerCertificates(companyId, customerCode);
        if (svcResponse.statusCode === 'ERROR') {
            if (svcResponse.errorMessage.error.code.toLowerCase() === 'EntityNotFoundError'.toLowerCase() && svcResponse.errorMessage.error.message.toLowerCase() === 'customer not found.') {
                message = 'Details for this customer are not present in your Avalara (AvaTax) Company.';
                customerPresent = false;
            } else {
                message = svcResponse.errorMessage.error.message;
            }
            result = {
                success: false,
                message: message,
                customerPresent: customerPresent
            };
            return result;
        }
        return {
            success: true,
            data: svcResponse
        };
    } catch (error) {
        LOGGER.warn('Error fetching customer details.' + error);
    }
}

/**
 * Get information about AvaTax subscriptions
 */
function verifyCertCaptureEnabled() {
    var svcResponse = null;
    try {
        svcResponse = avaTaxClient.getSubscriptions('', '', '', false);
        if (svcResponse.code == 'AuthenticationIncomplete' || svcResponse.code == 'AuthenticationException' || svcResponse.statusCode === 'SERVICE_UNAVAILABLE') {
            res = {
                success: false,
                authenticated: false,
                message: 'Authentication failed. Please make sure the AvaTax account credentials are configured under AvaTax Settings.'
            };
        } else {
            if (svcResponse.value.length > 0) {
                for (var i = 0; i < svcResponse.value.length; i++) {
                    var svc = svcResponse.value[i];
                    if (svc.subscriptionDescription.toString().toLowerCase() === 'certcapture') {
                        isCertCaptureEnabled = true;
                        break;
                    }
                }
            }
        }
    } catch (error) {
        LOGGER.warn('There was a problem checking the AvaTax connection.' + error);
    }
    return isCertCaptureEnabled;
}

/**
 * Return a popup form content for sending certificate invites to customers
 */
function inviteCustomer() {
    var SortedMap = require('dw/util/SortedMap');
    var viewObj = new SortedMap(); // can be accessed on the template using 'param' or 'pdict'.
    var email = params.email.value || '';
    var profileUuid = params.profileUuid.value || '';

    try {
        if (!email && !profileUuid) {
            viewObj.put('from', 'certlanding');
        } else {
            var customerObject = dw.object.SystemObjectMgr.querySystemObject('Profile', 'UUID = {0}', profileUuid);
            var customerCode = customerObject.customerNo;
            viewObj.put('email', email);
            viewObj.put('customerCode', customerCode);
        }

        var Template = require('dw/util/Template');
        var inviteCustomerTemplate = new Template('/avatax/certificates/avCertInvite').render(viewObj).text;
        if (inviteCustomerTemplate) {
            response.getWriter().print(inviteCustomerTemplate);
        }
    } catch (error) {
        LOGGER.warn('There was a problem sending a certificate invite.' + error);
        r.renderJSON({
            error: true,
            message: 'There was a problem processing this request. Please try again.'
        });
    }
}

/**
 * Sends a CertExpress invite to a customer
 */
function sendCertExpressInvite() {
    var res = {};
    var companyId = settingsObject.companyId || '';
    var email = params.email.value || '';
    var customerCode = params.customerCode.value || '';
    var createCertExpressInvitationModel = {
        recipient: email,
        deliveryMethod: 'email'
    };
    try {
        var result = avaTaxClient.certExpressInvite(companyId, customerCode, createCertExpressInvitationModel);
        if (result && result.statusCode === 'ERROR') {
            var message = result.errorMessage.error.message || '';
            res = {
                success: false,
                message: message
            };
        } else {
            res = {
                success: true
            };
        }
    } catch (error) {
        LOGGER.warn('There was a problem sending a certificate invite.' + error);
    }
    return r.renderJSON(res);
}

/**
 * Fetches all certification invites from AvaTax and returns a list
 */
function showCertInvites() {
    var currentMenuItemId = params.CurrentMenuItemId.value;
    var menuname = params.menuname.value;
    var mainmenuname = params.mainmenuname.value;

    var errormsg = !isCertCaptureEnabled ? 'CertCapture is not enabled for this AvaTax account. Please ensure AvaTax credentials configured under AvaTax Settings are correct. Please contact Avalara for help.' : '';

    var companyId = settingsObject.companyId || '';
    var invitations = [];
    var result = null;

    try {
        result = avaTaxClient.showCertExpressInvites(companyId);
        if (result && (result.statusCode === 'ERROR' || result.statusCode === 'SERVICE_UNAVAILABLE')) {
            if (typeof result.errorMessage === 'string') {
                if (result.errorMessage.toLowerCase().indexOf('sockettimeoutexception') >= 0) {
                    errormsg = 'Service timed out. This operation requires a larger timeout value. Please temporarily remove (/or increase) service timeout value for Administration > Operations > Services - profile.avatax.rest';
                } else errormsg = result.errorMessage;
            } else {
                errormsg = result.errorMessage.error.message;
            }
        } else if (!!result.value) {
            invitations = result.value;
            errormsg = null;
        } else {
            errormsg = 'Problem fetching certificate invites. Please check logs for details.';
            LOGGER.warn(errormsg);
        }
    } catch (error) {
        LOGGER.warn('Problem fetching certificate invites. Please check logs for details.' + error);
    }

    var viewObj = {
        CurrentMenuItemId: currentMenuItemId,
        menuname: menuname,
        mainmenuname: mainmenuname,
        isCertCaptureEnabled: isCertCaptureEnabled,
        errormsg: errormsg,
        invitations: invitations
    };

    app.getView(viewObj).render('/avatax/certificates/certInvites');
}

/**
 * Returns a template for update customer dialog
 */
function updateCustomerDetailsTemplate() {
    var Template = require('dw/util/Template');
    var SortedMap = require('dw/util/SortedMap');
    var viewObj = new SortedMap();
    var message = '';

    // var email = params.email.value || '';
    var profileUuid = params.profileUuid.value || '';

    try {
        var customerObject = dw.object.SystemObjectMgr.querySystemObject('Profile', 'UUID = {0}', profileUuid);
        var customerCode = customerObject.customerNo;
        var companyId = settingsObject.companyId;

        // Fetch customer details from AvaTax
        var svcResponse = avaTaxClient.getCustomerDetails(companyId, customerCode);

        if (!svcResponse) {
            LOGGER.warn('Error fetching customer details.');
        }

        if (svcResponse.statusCode === 'ERROR') {
            if (svcResponse.errorMessage.error.code.toLowerCase() === 'EntityNotFoundError'.toLowerCase() && svcResponse.errorMessage.error.message.toLowerCase() === 'customer not found.') {
                message = 'Details for this customer are not present in your Avalara (AvaTax) Company.';
            } else {
                message = svcResponse.errorMessage.error.message;
            }
            r.renderJSON({
                error: true,
                message: 'Details for this customer are not present in your Avalara (AvaTax) Company.'
            });
        } else {
            var avCustomerObj = svcResponse;

            var companyId = avCustomerObj.companyId || '';
            var name = avCustomerObj.name || '';
            var line1 = avCustomerObj.line1 || '';
            var city = avCustomerObj.city || '';
            var postalCode = avCustomerObj.postalCode || '';
            var region = avCustomerObj.region || '';
            var country = avCustomerObj.country || '';
            var emailAddress = avCustomerObj.emailAddress || '';

            viewObj.put('name', name);
            viewObj.put('line1', line1);
            viewObj.put('city', city);
            viewObj.put('postalCode', postalCode);
            viewObj.put('region', region);
            viewObj.put('country', country);
            viewObj.put('email', emailAddress);
            viewObj.put('customerCode', customerCode);
            viewObj.put('companyId', companyId);

            var updateCustomerDetailsTemplate = new Template('/avatax/certificates/avUpdateCustomerDetails').render(viewObj).text;
            if (updateCustomerDetailsTemplate) {
                response.getWriter().print(updateCustomerDetailsTemplate);
            }
        }
    } catch (error) {
        LOGGER.warn('Error fetching customer details.' + error);
        r.renderJSON({
            error: true,
            message: 'Error fetching customer details.'
        });
    }
}

/**
 * Update customer details at Avalara AvaTax
 */
function updateCustomerDetails() {
    var res = {};
    var companyId = settingsObject.companyId || '';
    var customerCode = params.customerCode.value || '';

    var name = params.name.value || '';
    var email = params.email.value || '';
    var line1 = params.line1.value || '';
    var line2 = params.line2.value || '';
    var city = params.city.value || '';
    var postalCode = params.postalCode.value || '';
    var region = params.region.value || '';
    var country = params.country.value || '';

    var customerModel = {
        name: name,
        emailAddress: email,
        line1: line1,
        line2: line2,
        city: city,
        postalCode: postalCode,
        region: region,
        country: country
    };

    try {
        var result = avaTaxClient.updateCustomerDetails(companyId, customerCode, customerModel);
        if (result && result.statusCode === 'ERROR') {
            var message = result.errorMessage.error.message || '';
            res = {
                success: false,
                message: message || ''
            };
        } else {
            res = {
                success: true
            };
        }
    } catch (error) {
        LOGGER.warn('There was an error updating customer details on AvaTax.' + error);
        res = {
            success: false,
            message: 'There was an error updating customer details on AvaTax.'
        };
    }
    return r.renderJSON(res);
}

function createCertificateTemplate() {
    var Template = require('dw/util/Template');
    var SortedMap = require('dw/util/SortedMap');
    var viewObj = new SortedMap();
    var message = '';

    var email = params.email.value || '';
    var profileUuid = params.profileUuid.value || '';

    try {
        var customerObject = dw.object.SystemObjectMgr.querySystemObject('Profile', 'UUID = {0}', profileUuid);
        var customerCode = customerObject.customerNo;
        var companyId = settingsObject.companyId;

        viewObj.put('customerCode', customerCode);
        viewObj.put('companyId', companyId);
        viewObj.put('email', email);

        var exposureZones = getExposureZones();

        var avtoken = avaTaxClient.createToken(companyId, {
            "customerNumber": customerCode
        });

        viewObj.put('exposureZones', exposureZones);
        viewObj.put('token', avtoken.token);

        var createCertificateTemplate = new Template('/avatax/certificates/avCreateCertificate').render(viewObj).text;
        if (createCertificateTemplate) {
            response.getWriter().print(createCertificateTemplate);
        } else {
            r.renderJSON({
                error: true,
                message: 'Error fetching customer details.'
            });
        }
    } catch (error) {
        LOGGER.warn('Error fetching customer details.' + error);
        r.renderJSON({
            error: true,
            message: 'Error fetching customer details.'
        });
    }
}

function getCertExemptionReasons() {
    var reasons = [{
            id: 56,
            name: 'AGRICULTURE'
        },
        {
            id: 75,
            name: 'BANKING ONLY'
        },
        {
            id: 76,
            name: 'CAPITAL IMPROVEMENT'
        },
        {
            id: 57,
            name: 'CHARITABLE/EXEMPT ORG'
        },
        {
            id: 58,
            name: 'COMMERCIAL AQUACULTURE (CN)'
        },
        {
            id: 59,
            name: 'COMMERCIAL FISHERY (CN)'
        },
        {
            id: 77,
            name: 'COMMON CARRIER'
        },
        {
            id: 60,
            name: 'DIRECT MAIL'
        },
        {
            id: 61,
            name: 'DIRECT PAY'
        },
        {
            id: 97,
            name: 'EDUCATIONAL ORG'
        },
        {
            id: 78,
            name: 'ENTERPRISE ZONE'
        },
        {
            id: 79,
            name: 'EXEMPT BY CLIENT'
        },
        {
            id: 80,
            name: 'EXEMPT BY STATUTE'
        },
        {
            id: 81,
            name: 'EXPORTERS'
        },
        {
            id: 16,
            name: 'EXPOSURE'
        },
        {
            id: 19,
            name: 'EXPOSURE: EXPIRED CERT'
        },
        {
            id: 21,
            name: 'EXPOSURE: INDIRECT CERT'
        },
        {
            id: 20,
            name: 'EXPOSURE: INVALID CERT'
        },
        {
            id: 18,
            name: 'EXPOSURE: MISSING CERT'
        },
        {
            id: 1,
            name: 'EXPOSURE: NON-DELIVERABLE'
        },
        {
            id: 62,
            name: 'FEDERAL GOV'
        },
        {
            id: 63,
            name: 'FOREIGN DIPLOMAT'
        },
        {
            id: 64,
            name: 'INDUSTRIAL PROD/MANUFACTURERS'
        },
        {
            id: 65,
            name: 'LOCAL GOVERNMENT'
        },
        {
            id: 94,
            name: 'LONG-TERM RENTAL'
        },
        {
            id: 82,
            name: 'MATERIAL PURCHASE'
        },
        {
            id: 66,
            name: 'MEDICAL'
        },
        {
            id: 67,
            name: 'NON-DELIVERABLE'
        },
        {
            id: 25,
            name: 'NON-NEXUS: EXPIRED CERT'
        },
        {
            id: 22,
            name: 'NON-NEXUS: EXPOSURE'
        },
        {
            id: 27,
            name: 'NON-NEXUS: INDIRECT CERT'
        },
        {
            id: 26,
            name: 'NON-NEXUS: INVALID CERT'
        },
        {
            id: 24,
            name: 'NON-NEXUS: MISSING CERT'
        },
        {
            id: 23,
            name: 'NON-NEXUS: NON-DELIVERABLE'
        },
        {
            id: 68,
            name: 'NON-RESIDENT'
        },
        {
            id: 69,
            name: 'OTHER/CUSTOM'
        },
        {
            id: 83,
            name: 'POLLUTION CONTROL'
        },
        {
            id: 84,
            name: 'PRIME CONTRACTOR'
        },
        {
            id: 85,
            name: 'R&D'
        },
        {
            id: 98,
            name: 'RELIGIOUS/EDUCATIONAL ORG'
        },
        {
            id: 99,
            name: 'RELIGIOUS ORG'
        },
        {
            id: 71,
            name: 'RESALE'
        },
        {
            id: 100,
            name: 'STATE GOV'
        },
        {
            id: 73,
            name: 'TAXABLE'
        },
        {
            id: 74,
            name: 'TRIBAL GOVERNMENT'
        }
    ];

    return reasons;
}


function getExposureZones() {
    var result = avaTaxClient.getCertificateExposureZones();
    var exposureZones = [];
    for (let i = 0; i < result.value.length; i++) {
        exposureZones.push(result.value[i].name);
    }
    return exposureZones;
}

function viewCertificateTemplate() {
    var Template = require('dw/util/Template');
    var SortedMap = require('dw/util/SortedMap');
    var viewObj = new SortedMap();
    var message = '';

    var profileUuid = params.profileUuid.value || '';
    var certificateId = params.certificateId.value || '';

    try {
        var companyId = settingsObject.companyId;

        // Fetch customer details from AvaTax
        var avCertObject = avaTaxClient.getCertificateDetails(companyId, certificateId);

        if (avCertObject && avCertObject.statusCode === 'ERROR') {
            message = avCertObject.errorMessage.error.message || '';
            r.renderJSON({
                error: true,
                message: message || ''
            });
        }

        viewObj.put('certificateId', avCertObject.id || '');
        viewObj.put('companyId', avCertObject.companyId.toString() || '');
        viewObj.put('signedDate', avCertObject.signedDate ? avCertObject.signedDate.toString() : '');
        viewObj.put('expirationDate', avCertObject.expirationDate ? avCertObject.expirationDate.toString() : '');
        viewObj.put('filename', avCertObject.filename.toString() == 'n/a' ? '' : avCertObject.filename.toString());
        viewObj.put('documentExists', avCertObject.documentExists ? avCertObject.documentExists : false);
        viewObj.put('valid', avCertObject.valid ? avCertObject.valid : false);
        viewObj.put('verified', avCertObject.verified ? avCertObject.verified : false);
        viewObj.put('exemptPercentage', avCertObject.exemptPercentage ? avCertObject.exemptPercentage.toString() : '0');
        viewObj.put('exemptionReason', avCertObject.validatedExemptionReason ? avCertObject.validatedExemptionReason.name : '');
        viewObj.put('status', avCertObject.status ? avCertObject.status.toString() : '');
        viewObj.put('createdDate', avCertObject.createdDate ? avCertObject.createdDate.toString() : '');
        viewObj.put('modifiedDate', avCertObject.modifiedDate ? avCertObject.modifiedDate.toString() : '');
        viewObj.put('exposureZone', avCertObject.exposureZone ? avCertObject.exposureZone.name : '');

        var certificateExemptionReasons = getCertExemptionReasons();
        viewObj.put('certificateExemptionReasons', certificateExemptionReasons);

        var exposureZones = getExposureZones();
        viewObj.put('exposureZones', exposureZones);

        var viewCertificateTemplate = new Template('/avatax/certificates/avViewCertificate').render(viewObj).text;
        if (viewCertificateTemplate) {
            response.getWriter().print(viewCertificateTemplate);
        } else {
            r.renderJSON({
                error: true,
                message: 'There was an error fetching certificate details from AvaTax.'
            });
        }
    } catch (error) {
        LOGGER.warn('There was an error fetching certificate details from AvaTax. ' + error.hasOwnProperty('stack') ? error.stack : error.message);
        r.renderJSON({
            error: true,
            message: 'There was an error fetching certificate details from AvaTax.'
        });
    }
}


function viewStorefrontCertificateTemplate() {
    var Template = require('dw/util/Template');
    var SortedMap = require('dw/util/SortedMap');
    var viewObj = new SortedMap();
    var message = '';

    var profileUuid = customer.profile.UUID || '';
    var certificateId = params.certificateId.value || '';

    try {
        var customerObject = dw.object.SystemObjectMgr.querySystemObject('Profile', 'UUID = {0}', profileUuid);
        var companyId = settingsObject.companyId;

        // Fetch customer details from AvaTax
        var avCertObject = avaTaxClient.getCertificateDetails(companyId, certificateId);

        if (avCertObject && avCertObject.statusCode === 'ERROR') {
            message = avCertObject.errorMessage.error.message || '';
            r.renderJSON({
                error: true,
                message: message || ''
            });
        }

        viewObj.put('certificateId', avCertObject.id || '');
        viewObj.put('companyId', avCertObject.companyId.toString() || '');
        viewObj.put('signedDate', avCertObject.signedDate ? avCertObject.signedDate.toString() : '');
        viewObj.put('expirationDate', avCertObject.expirationDate ? avCertObject.expirationDate.toString() : '');
        viewObj.put('filename', avCertObject.filename.toString() == 'n/a' ? '' : avCertObject.filename.toString());
        viewObj.put('documentExists', avCertObject.documentExists ? avCertObject.documentExists : false);
        viewObj.put('valid', avCertObject.valid ? avCertObject.valid : false);
        viewObj.put('verified', avCertObject.verified ? avCertObject.verified : false);
        viewObj.put('exemptPercentage', avCertObject.exemptPercentage ? avCertObject.exemptPercentage.toString() : '0');
        viewObj.put('exemptionReason', avCertObject.validatedExemptionReason ? avCertObject.validatedExemptionReason.name : '');
        viewObj.put('status', avCertObject.status ? avCertObject.status.toString() : '');
        viewObj.put('createdDate', avCertObject.createdDate ? avCertObject.createdDate.toString() : '');
        viewObj.put('modifiedDate', avCertObject.modifiedDate ? avCertObject.modifiedDate.toString() : '');
        viewObj.put('exposureZone', avCertObject.exposureZone ? avCertObject.exposureZone.name : '');

        var certificateExemptionReasons = getCertExemptionReasons();
        viewObj.put('certificateExemptionReasons', certificateExemptionReasons);

        var exposureZones = getExposureZones();
        viewObj.put('exposureZones', exposureZones);

        var viewCertificateTemplate = new Template('/avatax/certificates/sfViewCert').render(viewObj).text;
        if (viewCertificateTemplate) {
            response.getWriter().print(viewCertificateTemplate);
        } else {
            r.renderJSON({
                error: true,
                message: 'There was an error fetching certificate details from AvaTax.'
            });
        }
    } catch (error) {
        LOGGER.warn('There was an error fetching certificate details from AvaTax. ' + error.hasOwnProperty('stack') ? error.stack : error.message);
        r.renderJSON({
            error: true,
            message: 'There was an error fetching certificate details from AvaTax.'
        });
    }
}


function editCertificateDetails() {
    var res = {};
    var companyId = settingsObject.companyId || '';
    var certificateId = params.certificateId.value || '';
    var profileUuid = params.profileUuid.value || '';

    try {
        var customerObject = dw.object.SystemObjectMgr.querySystemObject('Profile', 'UUID = {0}', profileUuid);
        var customerCode = customerObject.customerNo;
        // Fetch customer details from AvaTax
        var avCustomerObj = avaTaxClient.getCustomerDetails(companyId, customerCode);

        var name = avCustomerObj.name || '';
        var line1 = avCustomerObj.line1 || '';
        var city = avCustomerObj.city || '';
        var postalCode = avCustomerObj.postalCode || '';
        var region = avCustomerObj.region || '';
        var country = avCustomerObj.country || '';

        var certificateModel = {
            signedDate: params.signedDate.value.toString() || '',
            expirationDate: params.expirationDate.value.toString() || '',
            exemptionReason: {
                name: params.exemptionReason.value.toString() || ''
            },
            customers: [{
                customerCode: customerCode || '',
                name: name || '',
                line1: line1 || '',
                city: city || '',
                postalCode: postalCode || '',
                country: country || '',
                region: region || ''
            }],
            exposureZone: {
                name: params.exposureZone.value || ''
            }
        };

        var result = avaTaxClient.updateCertificate(companyId, certificateId, certificateModel);

        if (result && result.statusCode === 'ERROR') {
            var message = result.errorMessage.error.message || '';
            res = {
                success: false,
                message: message || ''
            };
        } else {
            res = {
                success: true
            };
        }
    } catch (error) {
        LOGGER.warn('There was an error fetching certificate details from AvaTax.' + error);
        r.renderJSON({
            success: false,
            message: 'There was an error fetching certificate details from AvaTax.'
        });
    }
    r.renderJSON(res);
}


function editStorefrontCertificateDetails() {
    var res = {};
    var companyId = settingsObject.companyId || '';
    var certificateId = params.certificateId.value || '';
    var profileUuid = customer.profile.UUID || '';

    try {
        var customerObject = dw.object.SystemObjectMgr.querySystemObject('Profile', 'UUID = {0}', profileUuid);
        var customerCode = customerObject.customerNo;

        // Fetch customer details from AvaTax
        var avCustomerObj = avaTaxClient.getCustomerDetails(companyId, customerCode);

        var name = avCustomerObj.name || '';
        var line1 = avCustomerObj.line1 || '';
        var city = avCustomerObj.city || '';
        var postalCode = avCustomerObj.postalCode || '';
        var region = avCustomerObj.region || '';
        var country = avCustomerObj.country || '';

        var certificateModel = {
            signedDate: params.signedDate.value.toString() || '',
            expirationDate: params.expirationDate.value.toString() || '',
            exemptionReason: {
                name: params.exemptionReason.value.toString() || ''
            },
            customers: [{
                customerCode: customerCode || '',
                name: name || '',
                line1: line1 || '',
                city: city || '',
                postalCode: postalCode || '',
                country: country || '',
                region: region || ''
            }],
            exposureZone: {
                name: params.exposureZone.value || ''
            }
        };

        var result = avaTaxClient.updateCertificate(companyId, certificateId, certificateModel);

        if (result && result.statusCode === 'ERROR') {
            var message = result.errorMessage.error.message || '';
            res = {
                success: false,
                message: message || ''
            };
        } else {
            res = {
                success: true
            };
        }
    } catch (error) {
        LOGGER.warn('There was an error fetching certificate details from AvaTax.' + error);
        r.renderJSON({
            success: false,
            message: 'There was an error fetching certificate details from AvaTax.'
        });
    }
    r.renderJSON(res);
}

function invalidateCertificate() {
    var res = {};
    var unlinkPreference = params.unlinkPreference.value || false;
    var certificateId = params.certificateId.value || '';
    var profileUuid = params.profileUuid.value || '';
    var companyId = settingsObject.companyId || '';

    try {
        var customerObject = dw.object.SystemObjectMgr.querySystemObject('Profile', 'UUID = {0}', profileUuid);
        var customerCode = customerObject.customerNo;
        var model = {
            customers: [customerCode]
        };
        // Unlink a customer
        var unlinkCustomerRes = avaTaxClient.unlinkCustomer(companyId, certificateId, model);
        if (unlinkCustomerRes && unlinkCustomerRes.statusCode === 'ERROR') {
            var message = unlinkCustomerRes.errorMessage.error.message || '';
            res = {
                success: false,
                message: message || ''
            };
        } else {
            res = {
                success: true
            };
            if (!!unlinkPreference) {
                // Unlink a certificate from the company - deletes
                var unlinkCertRes = avaTaxClient.unlinkCertificate(companyId, certificateId);
                if (unlinkCertRes && unlinkCertRes.statusCode === 'ERROR') {
                    var message = unlinkCertRes.errorMessage.error.message || '';
                    res = {
                        success: false,
                        message: message || ''
                    };
                }
            }
        }
    } catch (error) {
        LOGGER.warn('There was an error fetching certificate details from AvaTax.' + error);
        r.renderJSON({
            success: false,
            message: 'There was an error fetching certificate details from AvaTax.'
        });
    }

    r.renderJSON(res);
}


function invalidateStorefrontCertificate() {
    var res = {};
    var unlinkPreference = params.unlinkPreference.value || false;
    var certificateId = params.certificateId.value || '';
    var profileUuid = customer.profile.UUID || '';
    var companyId = settingsObject.companyId || '';

    try {
        var customerObject = dw.object.SystemObjectMgr.querySystemObject('Profile', 'UUID = {0}', profileUuid);
        var customerCode = customerObject.customerNo;
        var model = {
            customers: [customerCode]
        };
        // Unlink a customer
        var unlinkCustomerRes = avaTaxClient.unlinkCustomer(companyId, certificateId, model);
        if (unlinkCustomerRes && unlinkCustomerRes.statusCode === 'ERROR') {
            var message = unlinkCustomerRes.errorMessage.error.message || '';
            res = {
                success: false,
                message: message || ''
            };
        } else {
            res = {
                success: true
            };
            if (!!unlinkPreference) {
                // Unlink a certificate from the company - deletes
                var unlinkCertRes = avaTaxClient.unlinkCertificate(companyId, certificateId);
                if (unlinkCertRes && unlinkCertRes.statusCode === 'ERROR') {
                    var message = unlinkCertRes.errorMessage.error.message || '';
                    res = {
                        success: false,
                        message: message || ''
                    };
                }
            }
        }
    } catch (error) {
        LOGGER.warn('There was an error fetching certificate details from AvaTax.' + error);
        r.renderJSON({
            success: false,
            message: 'There was an error fetching certificate details from AvaTax.'
        });
    }

    r.renderJSON(res);
}

function createCustomerRecord() {
    var res = {};
    var companyId = settingsObject.companyId || '';
    var customerCode = params.customerCode.value || '';

    var name = params.name.value || '';
    var email = params.email.value || '';
    var line1 = params.line1.value || '';
    var line2 = params.line2.value || '';
    var city = params.city.value || '';
    var postalCode = params.postalCode.value || '';
    var region = params.region.value || '';
    var country = params.country.value || '';

    var customerModel = [{
        name: name,
        emailAddress: email,
        line1: line1,
        line2: line2,
        city: city,
        postalCode: postalCode,
        region: region,
        country: country,
        customerCode: customerCode
    }];

    try {
        var result = avaTaxClient.createCustomer(companyId, customerModel);
        if (result && result.statusCode === 'ERROR') {
            var message = result.errorMessage.error.message || '';
            res = {
                success: false,
                message: message || ''
            };
        } else {
            res = {
                success: true
            };
        }
    } catch (error) {
        LOGGER.warn('There was an error updating customer details on AvaTax.' + error);
        res = {
            success: false,
            message: 'There was an error updating customer details on AvaTax.'
        };
    }
    return r.renderJSON(res);
}

function createCustomerRecordTemplate() {
    var Template = require('dw/util/Template');
    var SortedMap = require('dw/util/SortedMap');
    var viewObj = new SortedMap();
    var profileUuid = params.profileUuid.value || '';

    try {
        var customerObject = dw.object.SystemObjectMgr.querySystemObject('Profile', 'UUID = {0}', profileUuid);
        var customerCode = customerObject.customerNo;
        var companyId = settingsObject.companyId;

        viewObj.put('name', (customerObject.firstName || '') + ' ' + (customerObject.lastName || ''));
        viewObj.put('email', customerObject.email || '');

        viewObj.put('customerCode', customerCode);
        viewObj.put('companyId', companyId);

        viewObj.put('createCustomerDialog', true);

        var updateCustomerDetailsTemplate = new Template('/avatax/certificates/avUpdateCustomerDetails').render(viewObj).text;
        if (updateCustomerDetailsTemplate) {
            response.getWriter().print(updateCustomerDetailsTemplate);
        }
    } catch (error) {
        LOGGER.warn('Error fetching customer details.' + error);
        r.renderJSON({
            error: true,
            message: 'Error fetching customer details.'
        });
    }
}

exports.Start = guard.ensure(['https', 'get'], start);
exports.ShowAllCustomers = guard.ensure(['https', 'get'], showAllCustomers);
exports.ShowCustomer = guard.ensure(['https', 'get'], showCustomer);
exports.InviteCustomer = guard.ensure(['get'], inviteCustomer);
exports.SendCertExpressInvite = guard.ensure(['post'], sendCertExpressInvite);
exports.ShowCertInvites = guard.ensure(['get'], showCertInvites);
exports.UpdateCustomerDetailsTemplate = guard.ensure(['get'], updateCustomerDetailsTemplate);
exports.UpdateCustomerDetails = guard.ensure(['post'], updateCustomerDetails);
exports.CreateCertificateTemplate = guard.ensure(['get'], createCertificateTemplate);
exports.EditCertificateDetails = guard.ensure(['post'], editCertificateDetails);
exports.editStorefrontCertificateDetails = guard.ensure(['post'], editStorefrontCertificateDetails);
exports.ViewCertificateTemplate = guard.ensure(['get'], viewCertificateTemplate);
exports.ViewStorefrontCertificateTemplate = guard.ensure(['get'], viewStorefrontCertificateTemplate);
exports.InvalidateCertificate = guard.ensure(['post'], invalidateCertificate);
exports.InvalidateStorefrontCertificate = guard.ensure(['post'], invalidateStorefrontCertificate);
exports.CreateCustomerRecord = guard.ensure(['post'], createCustomerRecord);
exports.CreateCustomerRecordTemplate = guard.ensure(['get'], createCustomerRecordTemplate);
exports.verifyCertCaptureEnabled = guard.ensure(['get'], verifyCertCaptureEnabled);
exports.getCustomerDetailsFromAvatax = guard.ensure(['get'], getCustomerDetailsFromAvatax);
exports.getExposureZones = guard.ensure(['get'], getExposureZones);
exports.getCertExemptionReasons = guard.ensure(['get'], getCertExemptionReasons);