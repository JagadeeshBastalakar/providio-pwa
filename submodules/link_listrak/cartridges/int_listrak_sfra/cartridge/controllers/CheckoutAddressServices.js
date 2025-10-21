
var server = require('server');
server.extend(module.superModule);
var ltkSendSca = require('*/cartridge/controllers/ltkSendSca.js');

server.append('AddNewAddress', server.middleware.https, function (req, res, next) {
    if (dw.system.Site.current.preferences.custom.Listrak_Cartridge_Enabled) {
        ltkSendSca.SendSCAPost();
    }
    next();
});

module.exports = server.exports();
