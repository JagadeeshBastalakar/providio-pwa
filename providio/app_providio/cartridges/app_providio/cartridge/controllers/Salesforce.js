'use strict';

var server = require('server');

server.get('Chat', function (req, res, next) {
    var salesforceChatHelpers = require('*/cartridge/scripts/helpers/salesforceChatHelpers');
    var salesforceChatData = salesforceChatHelpers.getCustomerData(req);
    var saleforceChatPreference = salesforceChatHelpers.getPreferences();
    res.render('/salesforce/chat', {
        salesforceChatData: salesforceChatData,
        saleforceChatPreference: saleforceChatPreference
    });
    next();
});

module.exports = server.exports();