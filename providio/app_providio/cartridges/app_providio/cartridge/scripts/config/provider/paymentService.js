'use strict';
var Site = require('dw/system').Site;
var providerConfig = {

    getEnabledProvider: function () {
        return Site.getCurrent().getCustomPreferenceValue('paymentProvider');
    },
    configType: 'single',
    default: 'paymentProvider'
};

module.exports = providerConfig;