'use strict';

var server = require('server');
server.extend(module.superModule);

var pageMetaData = require('*/cartridge/scripts/middleware/pageMetaData');

/**
 * Extended this route to return account already exists error
 */
server.prepend('CreateAccount', function (req, res, next) {
    if (req.querystring.ID) {
        var OrderMgr = require('dw/order/OrderMgr');
        var order = OrderMgr.getOrder(req.querystring.ID);
        if (order && order.customerEmail) {
            var CustomerMgr = require('dw/customer/CustomerMgr');
            var login = order.customerEmail;
            var orderCustomer = CustomerMgr.getCustomerByLogin(login);
            var profile = (orderCustomer && orderCustomer.registered && orderCustomer.profile) || null;
            if (profile) {
                var Resource = require('dw/web/Resource');
                res.json({
                    error: [Resource.msg('error.message.account.already.exists', 'forms', null)]
                });
                this.emit('route:Complete', req, res);
                return null;
            }
        }
    }
    next();
});

/**
 * Extended this route to save company name to profile
 */
server.append('CreateAccount', function (req, res, next) {
    this.on('route:BeforeComplete', function (req, res) {
        var viewData = res.getViewData();
        if (viewData.success && viewData.order && (viewData.newCustomer && viewData.newCustomer.profile)) {
            var Transaction = require('dw/system/Transaction');
            var newCustomerProfile = viewData.newCustomer.profile;
            Transaction.wrap(function () {
                newCustomerProfile.companyName = (viewData.order.billingAddress && viewData.order.billingAddress.companyName) || '';
            });
        }

    });
    next();
});

/**
 * Extended this route to get the page title
 */
server.prepend('Confirm', function (req, res, next) {
    var Site = require('dw/system/Site');
    var pageMetaHelper = require('*/cartridge/scripts/helpers/pageMetaHelper');
    pageMetaHelper.setPageMetaTags(req.pageMetaData, Site.current);

    next();
}, pageMetaData.computedPageMetaData);

server.append('Confirm', function (req, res, next) {
    var Transaction = require('dw/system/Transaction');
    var URLUtils = require('dw/web/URLUtils');

    try {
        var lastOrderID = Object.prototype.hasOwnProperty.call(req.session.raw.privacy, 'orderID') ? req.session.raw.privacy.orderID : null;
        if (lastOrderID === req.form.orderID) {
            res.redirect(URLUtils.url('Home-Show'));
            // clear orderID from session
            req.session.raw.privacy.orderID = '';
            return next();
        }
        // save the orderID in session to identify the last order
        req.session.raw.privacy.orderID = req.form.orderID;
    } catch (e) {
        var Logger = require('dw/system/Logger');
        Logger.error("Order.js: exception occured :" + e.message);
        res.redirect(URLUtils.url('Home-Show'));
        // clear orderID from session
        req.session.raw.privacy.orderID = '';
    }

    next();
});

/**
 * Extended this route to get the page title
 */
server.prepend('Details', function (req, res, next) {
    var Site = require('dw/system/Site');
    var pageMetaHelper = require('*/cartridge/scripts/helpers/pageMetaHelper');
    pageMetaHelper.setPageMetaTags(req.pageMetaData, Site.current);

    next();
}, pageMetaData.computedPageMetaData);

/**
 * Extended this route to get the page title
 */
server.prepend('Track', function (req, res, next) {
    var Site = require('dw/system/Site');
    var pageMetaHelper = require('*/cartridge/scripts/helpers/pageMetaHelper');
    pageMetaHelper.setPageMetaTags(req.pageMetaData, Site.current);

    next();
}, pageMetaData.computedPageMetaData);

/**
 * Extended this route to get the page title
 */
server.prepend('History', function (req, res, next) {
    var Site = require('dw/system/Site');
    var pageMetaHelper = require('*/cartridge/scripts/helpers/pageMetaHelper');
    var URLUtils = require('dw/web/URLUtils');
    var viewData = res.getViewData();
    // set pagemeta Tags
    pageMetaHelper.setPageMetaTags(req.pageMetaData, Site.current);
    // return back to account page from order history page
    viewData.exitLinkUrl =  URLUtils.https('Account-Show').toString();

    next();
}, pageMetaData.computedPageMetaData);

module.exports = server.exports();
