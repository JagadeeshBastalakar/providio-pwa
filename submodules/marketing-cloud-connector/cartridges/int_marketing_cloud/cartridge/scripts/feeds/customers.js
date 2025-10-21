'use strict';

/**
 * @module feeds/customers
 */

/**
 * @type {dw.customer.CustomerMgr}
 */
const CustomerMgr = require('dw/customer/CustomerMgr');

/**
 * @type {module:models/export~Export}
 */
const Export = require('../models/export');

/**
 * @type {module:models/export~Export}
 */
var exportModel;
var PROFILE_CUSTOM_ATTRIBUTES = [];

function beforeStep(parameters, stepExecution) {
    exportModel = new Export(parameters, function(em){
        var d;
        // find customers modified within past year or since last run
        if (em.isIncremental && em.lastExported) {
            d = em.lastExported;
        } else {
            d = new Date();
            d.setFullYear( d.getFullYear() - 1 );
        }
        return CustomerMgr.searchProfiles('lastModified >= {0}', 'lastModified asc', d);
    });
    //retrieving the list of custom attributes from custom object
    if (exportModel && exportModel._model && exportModel._model.definition && ('customAttributes' in exportModel._model.definition && exportModel._model.definition.customAttributes)) {
        try {
            PROFILE_CUSTOM_ATTRIBUTES = JSON.parse(exportModel._model.definition.customAttributes);
        } catch(e) {
            PROFILE_CUSTOM_ATTRIBUTES = [];
        }
    }
    exportModel.writeHeader();
}

function getTotalCount(parameters, stepExecution) {
    return exportModel.dataIterator.getCount();
}

function read(parameters, stepExecution) {
    return exportModel.readNext();
}

/**
 * creating a custom logic to render values of the profile level custom attributes 
 * since the existing feed appears to be rendering object type
 * @param profile
 * @returns {Object}
 */
function getCustomAttribute(profile) {
    var result = {};
    try {
        if (PROFILE_CUSTOM_ATTRIBUTES && PROFILE_CUSTOM_ATTRIBUTES.length > 0) {
            for (var i = 0; i < PROFILE_CUSTOM_ATTRIBUTES.length; i++) {
                var customAttribute = PROFILE_CUSTOM_ATTRIBUTES[i];
                var parameterValue = '';
                if (customAttribute.attributeType === 'enum') {
                    if (profile && profile.custom[customAttribute.attributeID] && 'length' in profile.custom[customAttribute.attributeID] && profile.custom[customAttribute.attributeID].length > 0) {
                        var values = profile.custom[customAttribute.attributeID];
                        for (var j = 0; j < values.length; j++) {
                            parameterValue += values[j];
                            if (j != values.length -1) {
                                parameterValue += ","
                            } 
                        }
                    }
                } else if (customAttribute.attributeType === 'string') {
                    parameterValue = profile && profile.custom[customAttribute.attributeID] || '';
                }
                result[customAttribute.displayName] = parameterValue;
            }
        }
    } catch (e) {
        result = {};
    }
    return result;
}

/**
 * @param {dw.customer.Profile} profile
 * @param parameters
 * @param stepExecution
 * @returns {void|Array}
 */
function process(profile, parameters, stepExecution) {
    var skip = false;
    if (exportModel.isIncremental) {
        if (profile.lastModified < exportModel.lastExported) {
            skip = true;
        }
    }
    if (!skip) {
        var customAttributeValues = getCustomAttribute(profile);
        var data = {
            Customer: profile.getCustomer(),
            Profile: profile
        };
        if (customAttributeValues && Object.keys(customAttributeValues).length > 0){
            Object.keys(customAttributeValues).forEach(function (customAttributeValue){
                data[customAttributeValue] = customAttributeValues[customAttributeValue];
            });
        }
        return exportModel.buildRow(data);
    }
}

function write(lines, parameters, stepExecution) {
    for (var i = 0; i < lines.size(); i++) {
        exportModel.writeRow(lines.get(i));
    }
}

function afterStep(success, parameters, stepExecution) {
    exportModel.close();
}

module.exports = {
    beforeStep: beforeStep,
    getTotalCount: getTotalCount,
    read: read,
    process: process,
    write: write,
    afterStep: afterStep
};