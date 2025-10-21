'use strict';

/**
 * @namespace Customer
 */

var server = require('server');

/**
 * Customer-SearchCustomer : The Customer-SearchCustomer endpoint will check if submitted email is registered customer or not
 * @name Providio/Customer-SearchCustomer
 * @function
 * @memberof Customer
 * @param {querystringparameter} - email - email to query customer
 * @param {returns} - json
 * @param {serverfunction} - get
 */
server.get('SearchCustomer', function (req, res, next) {
    var CustomerMgr = require('dw/customer/CustomerMgr');

    if (CustomerMgr.getCustomerByLogin(req.querystring.email)) {
        res.json({
            customerExists: true
        });
    } else {
        res.json({
            customerExists: false
        });
    }

    return next();
});

module.exports = server.exports();
