'use strict';

var countriesHelpers = require('*/cartridge/scripts/helpers/countriesHelpers');

/**
 * @object {Class}
 * @typedef Address This class is used to manage B2C Customer address and REST API orchestration
 * activities between B2C Commerce and the Salesforce Platform
 * @property {Function} getRequestBodyForSetAddress Builds up the request body for the REST API operation
 * @property {Function} getRequestBodyForUpdateAddress Builds up the request body for the REST API operation
 * @property {Function} updateStatus Save / write the integration status on the address being interacted with
 * @property {Function} saveAddressId save the addressID attribute from the Salesforce Platform
 * @property {Function} updateSyncResponseText Audit a given synchronization event with a message and timestamp
 *
 * @constructor
 * @param {dw/customer/CustomerAddress} [address] address Represents the B2C Commerce customer address.
 */
function Address(address) {

    this.apiAddress = address;

    // Exit early if no address is provided
    if (!this.apiAddress) { return; }

    /**
     * @typedef {Object} setAddressDef Represents the set-Address-definition to be shared with the Salesforce Platform
     * @property {String} Name Describes the  attached to the customer address.
     * @property {String} Address__Street__s Describes the street attached to the customer address.
     * @property {String} Address__City__s Describes the city attached to the customer address.
     * @property {String} Address__PostalCode__s Describes the postal code attached to the customer address.
     * @property {String} Address__StateCode__ Describes the state code attached to the customer address.
     * @property {String} Address__CountryCode__s Describes the country code attached to the customer address.
     * @property {String} Address__Latitude__s Describes the latitude attached to the customer address.
     * @property {String} Address__Longitude__s Describes the longitude attached to the customer address.
     * @property {String} Address__GeocodeAccuracy__s Describes the geocode accuracy attached to the customer address.
     * @property {String} ParentId__c Describes the parent ID attached to the customer address.
     */

    /** @type {setAddressDef} */
    this.setAdressRequestObjectRepresentation = {
        "Name": address ? address.ID : '',
        "Address__Street__s": ((address && address.address1) || '') + ' ' + ((address && address.address2) || ''),
        "Address__City__s": address ? address.city : '',
        "Address__PostalCode__s": address ? address.postalCode : '',
        "Address__StateCode__s": (address && countriesHelpers.isCountryHasStates(address.countryCode.value)) ? address.stateCode : '',
        "Address__CountryCode__s": address ? address.countryCode.value : '',
        "Address__Latitude__s": request.geolocation.latitude,
        "Address__Longitude__s": request.geolocation.longitude,
        "Address__GeocodeAccuracy__s": '',
        "ParentId__c": customer.profile.custom.b2ccrm_accountId || ''
    };

    /**
     * @typedef {Object} updateAddressDef Represents the update-Address-definition to be shared with the Salesforce Platform
     * @property {String} Name Describes the  attached to the customer address.
     * @property {String} Address__Street__s Describes the street attached to the customer address.
     * @property {String} Address__City__s Describes the city attached to the customer address.
     * @property {String} Address__PostalCode__s Describes the postal code attached to the customer address.
     * @property {String} Address__StateCode__ Describes the state code attached to the customer address.
     * @property {String} Address__CountryCode__s Describes the country code attached to the customer address.
     * @property {String} Address__Latitude__s Describes the latitude attached to the customer address.
     * @property {String} Address__Longitude__s Describes the longitude attached to the customer address.
     * @property {String} Address__GeocodeAccuracy__s Describes the geocode accuracy attached to the customer address.
     */

    /** @type {updateAddressDef} */
    this.updateAdressRequestObjectRepresentation = {
        "Name": address ? address.ID : '',
        "Address__Street__s": ((address && address.address1) || '') + ' ' + ((address && address.address2) || ''),
        "Address__City__s": address ? address.city : '',
        "Address__PostalCode__s": address ? address.postalCode : '',
        "Address__StateCode__s": (address && countriesHelpers.isCountryHasStates(address.countryCode.value)) ? address.stateCode : '',
        "Address__CountryCode__s": address ? address.countryCode.value : '',
        "Address__Latitude__s": request.geolocation.latitude,
        "Address__Longitude__s": request.geolocation.longitude,
        "Address__GeocodeAccuracy__s": '',
    };
}

Address.prototype = {
    /**
     * @memberOf Customer Address
     * @function getRequestBodyForSetAddress
     * @description Builds up the request body for the REST API operation
    *
    * @returns {String} Returns the body to be used by the serviceRequest
    */
   getRequestBodyForSetAddress: function () {
        return JSON.stringify(this.setAdressRequestObjectRepresentation);
    },

    /**
     * @memberOf Customer Address
     * @function getRequestBodyForUpdateAddress
     * @description Builds up the request body for the REST API operation
     *
     * @returns {String} Returns the body to be used by the serviceRequest
     */
    getRequestBodyForUpdateAddress: function () {
        return JSON.stringify(this.updateAdressRequestObjectRepresentation);
    },

    /**
     * @function updateStatus
     * @memberOf Customer Address
     * @description Update the {custom.b2ccrm_syncStatus} attribute with the given {status}
     *
     * @param {String} status The status to save on the profile
     */
    updateStatus: function (status) {
        if (!this.apiAddress) { return; }
        require('dw/system/Transaction').wrap(function () {
            this.apiAddress.custom.b2ccrm_syncStatus = status;
        }.bind(this));
    },

    /**
     * @memberOf Customer Address
     * @function updateExternalId
     * @description Update the {custom.b2ccrm_addressId} attribute
     * with the given {addressID} from the Salesforce Platform
     *
     * @param {String} addressId The Salesforce Core account ID to save on the customer Address
     */
    saveAddressId: function (addressID) {
        if (!this.apiAddress) { return; }
        require('dw/system/Transaction').wrap(function () {
            if (addressID) { this.apiAddress.custom.b2ccrm_addressId = addressID; }
        }.bind(this));
    },

    /**
     * @memberOf Customer Address
     * @function updateSyncResponseText
     * @description Update the {custom.b2ccrm_syncResponseText} attribute with the given {text}
     *
     * @param {String} text The text to save within the sync-response-text set-of-string on the Address of a customer address book.
     */
    updateSyncResponseText: function (text) {
        if (!this.apiAddress) { return; }
        require('dw/system/Transaction').wrap(function () {
            var syncResponseText = (this.apiAddress.custom.b2ccrm_syncResponseText || []).slice(0);
            var thisDate = new Date();
            syncResponseText.push(require('dw/util/StringUtils').format('{0}: {1}', thisDate.toUTCString(), text));
            // In case the number of values is exceeding the quota, remove the oldest entry
            if (syncResponseText.length >= require('*/cartridge/scripts/b2ccrmsync/util/helpers').MAX_SET_ENTRIES) { syncResponseText.shift(); }
            this.apiAddress.custom.b2ccrm_syncResponseText = syncResponseText;
        }.bind(this));
    }
};

module.exports = Address;
