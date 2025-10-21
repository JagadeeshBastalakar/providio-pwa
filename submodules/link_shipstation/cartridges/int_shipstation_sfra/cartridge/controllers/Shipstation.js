/**
* controller endpoint for shipstation integration
* @module  controllers/Shipstation
*/

'use strict';

var server = require('server');
var requestHandle = require("*/cartridge/scripts/requestHandle");

// pull orders via GET update shipping status to shipped via POST

server.use('HandleRequest',  function (req, res, next) {
    res.render('shipstation/endpoint', {result: requestHandle.handle()}); 
    next();
});

module.exports = server.exports();


