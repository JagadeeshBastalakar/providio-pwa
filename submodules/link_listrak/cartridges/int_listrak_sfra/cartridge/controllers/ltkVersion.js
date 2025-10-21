var server = require('server');

server.get('Show', server.middleware.https, function (req, res, next) {
    require('dw/system/Site');
    if (dw.system.Site.current.preferences.custom.Listrak_Cartridge_Enabled)	{
        var ISML = require('dw/template/ISML');
        res.render('ltkVersion.isml');
    }
    next();
});

module.exports = server.exports();
