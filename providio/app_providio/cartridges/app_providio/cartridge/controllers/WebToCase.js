'use strict';

var server = require('server');

server.get('Success', server.middleware.https, function (req, res, next) {
    res.render('contactUs/webtocase-success.isml');
    next();
});

module.exports = server.exports();
