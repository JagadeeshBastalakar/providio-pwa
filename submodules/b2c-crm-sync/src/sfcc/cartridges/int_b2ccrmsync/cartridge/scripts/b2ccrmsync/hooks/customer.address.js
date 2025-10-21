'use strict';

/**
 * @module hooks/customer.address
 */

/**
 * @type {dw/system/Log}
 */
var LOGGER = require('dw/system/Logger').getLogger('CRMSync', 'hooks.customer.address');
var collections = require('*/cartridge/scripts/util/collections');
var Site = require('dw/system/Site').getCurrent();

/**
 * This method will send the given {customer address} details to Salesforce Core through REST API
 *
 * @param {String} action The action that triggered the process (insert/update)
 * @param {Object} config The config object.
 * @returns {Boolean} If the process has been a success or not
 */
function handleProcess(action, config) {

    var ServiceMgr = require('*/cartridge/scripts/b2ccrmsync/services/ServiceMgr');
    var addressModel = new (require('*/cartridge/scripts/b2ccrmsync/models/address'))(config.address);
    var Transaction = require('dw/system/Transaction');

    try {
        // Set the customer address status, meaning that we start the export process
        addressModel.updateStatus('not_exported');
        var requestBody = null;
        if (action == 'setAddress') {
            requestBody = addressModel.getRequestBodyForSetAddress();
        } else {
            requestBody = addressModel.getRequestBodyForUpdateAddress();
        }

        LOGGER.info('Exporting the customer address to Salesforce core. Here is the request body: {0}', requestBody);
        var result = ServiceMgr.callRestService('address', action, requestBody, null, null, config);

        // Error while calling the service
        // The service did not returned a 20x response
        if (result.status !== 'OK') {
            addressModel.updateStatus('failed');
            addressModel.updateSyncResponseText(require('dw/util/StringUtils').format('Status {0} ({1}): {2}', result.error, result.msg, result.errorMessage));
            LOGGER.error('Error occurred while exporting customer address: {0}({1}): {2}', result.status, result.msg, result.errorMessage);
            return false;
        }

        var resultObject = result.object;

        // The service returned a 20x response, but with an error in the response body
        if (resultObject && resultObject.success === false) {
            var errorsAsString = JSON.stringify(resultObject.errors);
            addressModel.updateStatus('failed');
            addressModel.updateSyncResponseText(errorsAsString);
            LOGGER.error('Error occurred while exporting customer address: {0}', errorsAsString);

            return false;
        }

        if (action == 'setAddress' && config.address && resultObject) {
            addressModel.saveAddressId(resultObject.id);
        }

        // The export succeed
        LOGGER.info('Successfully exported the customer address. Here is the response body: {0}', JSON.stringify(resultObject || {}));
        addressModel.updateStatus('exported');
        addressModel.updateSyncResponseText(require('dw/util/StringUtils').format('Successfully exported to Salesforce Org during the "{0}" logic.', action));

        return true;
    } catch (e) {
        addressModel.updateStatus('failed');
        addressModel.updateSyncResponseText(e.message);
        LOGGER.error('Error occurred while exporting customer address: {0}', e.message);
    }

    return false;
}

/**
 * @description Ensure the customer sync is enabled, and if so, process the customer sync
 * with the Salesforce platform (for customers that have been created)
 *
 * @param {Object} config The config object.
 * @return {Boolean} If the process has been a success or not
 */
function customerSetAddress(config) {
    if (!require('*/cartridge/scripts/b2ccrmsync/util/helpers').isIntegrationEnabled() || (config && !config.address)) {
        return false;
    }

    // Ensure the customer address sync is also enabled.
    var isSyncAddressEnabled = Site.getCustomPreferenceValue('b2ccrm_syncCustomerAddressEnabled');
    if (!isSyncAddressEnabled) {
        return false;
    }

    return handleProcess('setAddress', config);
}

/**
 * @description Ensure the customer sync is enabled, and if so, process the customer sync
 * with the Salesforce platform (for customers that have been created)
 *
 * @param {Object} config The config object.
 * @return {Boolean} If the process has been a success or not
 */
function customerUpdateAddress(config) {
    if (!require('*/cartridge/scripts/b2ccrmsync/util/helpers').isIntegrationEnabled() || (config && !config.address)) {
        return false;
    }

    // Ensure the customer address sync is also enabled.
    var isSyncAddressEnabled = Site.getCustomPreferenceValue('b2ccrm_syncCustomerAddressEnabled');
    if (!isSyncAddressEnabled) {
        return false;
    }

    return handleProcess('updateAddress', config);
}

module.exports.setAddress = customerSetAddress;
module.exports.updateAddress = customerUpdateAddress;
