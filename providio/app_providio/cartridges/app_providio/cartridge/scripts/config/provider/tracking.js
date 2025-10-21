'use strict';

var providerConfig = {

    getEnabledProvider: function () {
        // hardcoded as example, but could refer to a Site Pref or other location
        return ['trackingProviderA', 'trackingProviderB'];
    },
    configType: 'multi',
    default: 'trackingProvider'
};

module.exports = providerConfig;
