'use strict';

function getCustomerData(req) {
    var currentCustomer = req.currentCustomer.raw;
    if (currentCustomer.registered) {
        var profile = currentCustomer.getProfile();
        var salesforceChatData = {
            firstName: profile.firstName,
            lastName: profile.lastName,
            email: profile.email,
            phone: profile.phoneHome ? profile.phoneHome : profile.phoneMobile
        };
        return salesforceChatData;
    }

    return null;
}

function getPreferences() {
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
    return {
        salesforceChatEnabled: corePreferences.getPreference('salesforceChatEnabled'),
        salesforceChatInstanceUrl: corePreferences.getPreference('salesforceChatInstanceUrl'),
        salesforceChatPublicUrl: corePreferences.getPreference('salesforceChatPublicUrl'),
        salesforceChatOrgId: corePreferences.getPreference('salesforceChatOrgId'),
        salesforceChatDeveloperName: corePreferences.getPreference('salesforceChatDeveloperName'),
        salesforceChatDeploymentUrl: corePreferences.getPreference('salesforceChatDeploymentUrl'),
        salesforceChatDeploymentId: corePreferences.getPreference('salesforceChatDeploymentId'),
        salesforceChatButtonId: corePreferences.getPreference('salesforceChatButtonId'),
        salesforceChatApiEndPoint: corePreferences.getPreference('salesforceChatApiEndPoint'),
        salesforceChatOfflineSupportEnabled: corePreferences.getPreference('salesforceChatOfflineSupportEnabled'),
        salesforceChatScriptSRC: corePreferences.getPreference('salesforceChatScriptSRC')
    }
}

module.exports = {
    getCustomerData: getCustomerData,
    getPreferences: getPreferences
};
