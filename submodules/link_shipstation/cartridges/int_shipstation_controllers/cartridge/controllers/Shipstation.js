'use strict';

/**
 * 
 * Controller responsible for rendering response for ShipStation requests.
 *
 * @module controllers/Shipstation
 */

/* API includes */

var app = require('*/cartridge/scripts/app');

/* Script modules */

var requestHandle = require("*/cartridge/scripts/requestHandle");

/**
 * Runs scpript for handling request
 */
function handleRequest(){
    response.setHttpHeader("Content-Type", "application/xml");	
    app.getView({
        result: requestHandle.handle()
    }).render('shipstation/endpoint');	
}

/* Web exposed methods */

exports.HandleRequest = handleRequest;
exports.HandleRequest.public = true;