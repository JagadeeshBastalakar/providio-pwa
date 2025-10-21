'use strict';

var server = require('server');
server.extend(module.superModule);

var Site = require('dw/system/Site');

var pageMetaData = require('*/cartridge/scripts/middleware/pageMetaData');
var pageMetaHelper = require('*/cartridge/scripts/helpers/pageMetaHelper');
var recaptchaProtection = require('*/cartridge/scripts/recaptcha/middleware/recaptcha');
var userLoggedIn = require('*/cartridge/scripts/middleware/userLoggedIn');

/**
 * Checks if the email value entered is correct format
 * @param {string} email - email string to check if valid
 * @returns {boolean} Whether email is valid
 */
function validateEmail(email) {
    var regex = /^[\w.%+-]+@[\w.-]+\.[\w]{2,6}$/;
    return regex.test(email);
}

/**
 * This route is extended to handle:
 * recaptcha validation
*/
server.prepend(
    'SubmitRegistration',
    server.middleware.https,
    recaptchaProtection,
    function (req, res, next) {
        next();
    }
);

/**
 * This route is extended to handle:
 * google services : recaptcha feature
*/
server.prepend(
    'Login',
    server.middleware.https,
    recaptchaProtection,
    function (req, res, next) {
        next();
    }
);

/**
 *  This route is extended to Handle :
 *  1. Bopis feature
 */
server.append('Login', function (req, res, next) {
    var collections = require('*/cartridge/scripts/util/collections');
    var StoreMgr = require('dw/catalog/StoreMgr');
    var isPickupInStoreEnabled = Site.getCurrent().getCustomPreferenceValue('enableStorePickUp');
    if (isPickupInStoreEnabled && !session.custom.storeId && customer.authenticated) {
        var BasketMgr = require('dw/order/BasketMgr');
        var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');
        var currentCurrency = session.currency.currencyCode;
        var storePickupID = storeHelpers.getStorePickupMethodID(currentCurrency);
        var currentBasket = BasketMgr.getCurrentBasket();
        if (currentBasket) {
            var shipments = currentBasket.getShipments() || null;
            if (shipments) {
                collections.map(shipments, function (shipment) {
                    if (shipment.shippingMethodID == storePickupID && shipment.productLineItems.length > 0) {
                        var storeId = shipment.productLineItems[0].custom.fromStoreId;
                        if (storeId) {
                            var store = StoreMgr.getStore(storeId);
                            session.custom.storeId = store.ID;
                            session.custom.storeName = store.name;
                        }
                    }
                });
            }
        }
    }

    return next();
});

/**
 * Extended this route to get the page title
 */
server.prepend('Show', function (req, res, next) {
    pageMetaHelper.setPageMetaTags(req.pageMetaData, Site.current);

    next();
}, pageMetaData.computedPageMetaData);

/**
 * This route is extended to handle:
 * 1. GiftCertificate feature (to Show the total GC Amounnt including all the GC Issued to that Customer in Account Page)
 */
server.append('Show', function (req, res, next) {
    var isGiftCertEnabled = Site.getCurrent().getCustomPreferenceValue('isGiftCertEnabled');
    if (isGiftCertEnabled) {
        var accountModel = require('*/cartridge/models/account');
        var CSRFProtection = require('dw/web/CSRFProtection');
        var Money = require('dw/value/Money');
        var formatMoney = require('dw/util/StringUtils').formatMoney;
        var viewData = res.getViewData();
        if (req.currentCustomer.raw.authenticated) {
            viewData.gcBalance = null;
            if (req.currentCustomer.profile) {
                var customerNumber = req.currentCustomer.profile.customerNo;
                viewData.gcBalance = formatMoney(new Money(accountModel.getGiftCardBalance(customerNumber), session.getCurrency()));
                viewData.currencySymbol = session.getCurrency().getSymbol();
                viewData.CSRFTokenName = CSRFProtection.getTokenName();
                viewData.CSRFToken = CSRFProtection.generateToken();
            }
        }
        viewData.giftcardForm = server.forms.getForm('billing');
        res.setViewData(viewData);
    }

    next();
});

/**
 * Extended this route to get the page title
 */
server.prepend('EditProfile', function (req, res, next) {
    pageMetaHelper.setPageMetaTags(req.pageMetaData, Site.current);

    next();
}, pageMetaData.computedPageMetaData);

/**
 * Extended this route to get the page title
 */
server.prepend('EditPassword', function (req, res, next) {
    pageMetaHelper.setPageMetaTags(req.pageMetaData, Site.current);

    next();
}, pageMetaData.computedPageMetaData);

/**
 * Account-PasswordResetDialogForm : The Account-PasswordResetDialogForm endpoint is the endpoint that gets hit once the shopper has clicked forgot password and has submitted their email address to request to reset their password
 * @name Base/Account-PasswordResetDialogForm
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {querystringparameter} - mobile - a flag determining whether or not the shopper is on a mobile sized screen
 * @param {httpparameter} - loginEmail - Input field, the shopper's email address
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.replace('PasswordResetDialogForm', server.middleware.https, function (req, res, next) {
    var CustomerMgr = require('dw/customer/CustomerMgr');
    var Resource = require('dw/web/Resource');
    var URLUtils = require('dw/web/URLUtils');
    var accountHelpers = require('*/cartridge/scripts/helpers/accountHelpers');

    var email = req.form.loginEmail;
    var errorMsg;
    var isValid;
    var resettingCustomer;
    var mobile = req.querystring.mobile;
    var receivedMsgHeading = Resource.msg('label.resetpasswordreceived', 'login', null);
    var receivedMsgBody = Resource.msg('msg.requestedpasswordreset', 'login', null);
    var buttonText = Resource.msg('button.text.loginform', 'login', null);
    var returnUrl = URLUtils.url('Login-Show').toString();
    if (email) {
        isValid = validateEmail(email);
        if (isValid) {
            resettingCustomer = CustomerMgr.getCustomerByLogin(email);
            if (resettingCustomer) {
                accountHelpers.sendPasswordResetEmail(email, resettingCustomer);
            }
            res.json({
                success: true,
                receivedMsgHeading: receivedMsgHeading,
                receivedMsgBody: receivedMsgBody,
                buttonText: buttonText,
                mobile: mobile === 'true',
                returnUrl: returnUrl
            });
        } else {
            errorMsg = Resource.msg('error.message.passwordreset', 'login', null);
            res.json({
                fields: {
                    loginEmail: errorMsg
                }
            });
        }
    } else {
        errorMsg = Resource.msg('error.message.required', 'login', null);
        res.json({
            fields: {
                loginEmail: errorMsg
            }
        });
    }
    next();
});

if (Site.getCurrent().getCustomPreferenceValue('gdprEnabled')) {
    /**
     * Account-DeleteData : via self-service My Account portal (Delete My Data option in My Account page)
     * @function
     * @memberof Account
     * @param {middleware} - server.middleware.https
     * @param {userLoggedIn} - userLoggedIn.validateLoggedIn
     */
    server.replace('DeleteData',
        server.middleware.https,
        userLoggedIn.validateLoggedIn,
        function (req, res, next) {
            var CustomerMgr = require('dw/customer/CustomerMgr');
            var HookManager = require('dw/system/HookMgr');
            var Transaction = require('dw/system/Transaction');
            var URLUtils = require('dw/web/URLUtils');
            var GiftCertificateMgr = require('dw/order/GiftCertificateMgr');
            var collections = require('*/cartridge/scripts/util/collections');
            var Logger = require('dw/system/Logger');
            var Calendar = require('dw/util/Calendar');
            var StringUtils = require('dw/util/StringUtils');
            var CustomObjectMgr = require('dw/object/CustomObjectMgr');
            var cal = new Calendar();
            var currentCustomer = req.currentCustomer.raw;
            var deleteMyData = req.querystring.deleteMyData || null;
            if (deleteMyData) {
                // Initialize a default customer details object
                // This object is sent as parameter to the {app.account.deletecustomer.after} hook
                // and can be used to perform some logic after the deletion (i.e. send a confirmation email)
                var customerDetails = {
                    email: currentCustomer.getProfile().getEmail(),
                    firstName: currentCustomer.getProfile().getFirstName(),
                    lastName: currentCustomer.getProfile().getLastName(),
                };

                // Log entries including relevant details such as user ID, timestamp, and the types of data deleted.
                var timeStamp = StringUtils.formatCalendar(cal, 'yyyy-MM-dd\'T\'HH:mm:ss.SSS\'Z\'');
                var LOGGER = Logger.getLogger('gdprComplianceDeleteData', 'deleteData');
                Logger.info('DeleteData:GDPR compliance implementation of self service data deletion by the user.' + '\n' + "user ID:" + customerDetails.email + '\n' + "Time Stamp:" + timeStamp + '\n' + "Types of data deleted:" + "customer record," + "customer credentials," + "customer profile," + "address-book with all addresses," + "customer payment instruments," + "customer product lists" + "memberships in customer groups," + "tracking data");

                // Fire the {app.account.deletecustomer.before} hook to allow other cartridge
                // to do some logic before to the deletion
                if (HookManager.hasHook('app.account.deletecustomer.before')) {
                    var beforeHookResult = HookManager.callHook('app.account.deletecustomer.before',
                        'beforeProcess',
                        currentCustomer
                    );

                    // If a customerDetails object is sent back through the hook, let's merge it with the
                    // default one from this script
                    // It allows other cartridges to add customers details that will be sent to the
                    // {app.account.deletecustomer.after} hook
                    if (!empty(beforeHookResult) && !empty(beforeHookResult.customerDetails)) {
                        Object.keys(beforeHookResult.customerDetails).forEach(function (key) {
                            customerDetails[key] = beforeHookResult.customerDetails[key];
                        });
                    }
                }

                /**
                 * Removing customer 'seriesNotifications' custom object data from SFCC before removing customer
                 */
                var email = customerDetails.email;
                try {
                    var isCOExist = CustomObjectMgr.queryCustomObject('seriesNotifications', "custom.email = '" + email + "'");
                    if (isCOExist) {
                        var customerSubscriberData = CustomObjectMgr.getCustomObject('seriesNotifications', email);
                        Transaction.wrap(function () {
                            CustomObjectMgr.remove(customerSubscriberData);
                        });
                    }
                } catch (e) {
                    Logger.error('Please enable series subscription :' + e.message);
                }

                /**
                 * Removing customer 'BackInStockNotifications' custom object data from SFCC before removing customer
                 */
                var bisn = CustomObjectMgr.getAllCustomObjects('BackInStockNotifications');
                if (bisn.count > 0) {
                    while (bisn.hasNext()) {
                        var customObj = bisn.next();
                        var customObjEmail = customObj.custom.email;
                        if (customObjEmail === email) {
                            Transaction.wrap(function () {
                                CustomObjectMgr.remove(customObj);
                            });
                        }
                    }
                }

                /**
                 * Removing Customer ID from Gift Certificate attribute 'Venue Customer ID' before removing customer
                 */
                var customerOrders = currentCustomer.orderHistory && currentCustomer.orderHistory.orders;
                while (customerOrders.hasNext()) {
                    var order = customerOrders.next();
                    collections.forEach(order.paymentInstruments, function (paymentInstrument) {
                        var paymentMethod = paymentInstrument.paymentMethod;
                        if (paymentMethod == "GIFT_CERTIFICATE") {
                            var giftCertificate = GiftCertificateMgr.getGiftCertificateByCode(paymentInstrument.giftCertificateCode);
                            Transaction.wrap(function () {
                                giftCertificate.custom.externalCustomerNumber = '';
                            });
                        }
                    });
                }

                /**
                 * As per the docs, CustomerMgr.removeCustomerTrackingData() is doing the following
                 * https://documentation.b2c.commercecloud.salesforce.com/DOC1/index.jsp?topic=%2Fcom.demandware.dochelp%2FDWAPI%2Fscriptapi%2Fhtml%2Fapi%2Fclass_dw_customer_CustomerMgr.html&cp=0_16_2_6_10&anchor=dw_customer_CustomerMgr_removeCustomerTrackingData_Customer_DetailAnchor
                 *
                 * Removes (asynchronously) tracking data for this customer (from external systems or data stores).
                 * This will not remove the customer from the database, nor will it prevent tracking to start again
                 * in the future for this customer. The customer is identified by login / email /customerNo / cookie
                 * when its a registered customer, and by cookie when its an anonymous customer.
                 */
                CustomerMgr.removeCustomerTrackingData(currentCustomer);

                Transaction.wrap(function () {
                    /**
                     * As per the docs, CustomerMgr.removeCustomer() is doing the following
                     * https://documentation.b2c.commercecloud.salesforce.com/DOC1/index.jsp?topic=%2Fcom.demandware.dochelp%2FDWAPI%2Fscriptapi%2Fhtml%2Fapi%2Fclass_dw_customer_CustomerMgr.html&resultof=%22customermgr%22%20&anchor=dw_customer_CustomerMgr_removeCustomer_Customer_DetailAnchor
                     *
                     * Logs out the supplied customer and deletes the customer record.
                     * The customer must be a registered customer and the customer must currently be logged in.
                     * The customer must be logged in for security reasons to ensure that only the customer
                     * itself can remove itself from the system. While logout the customers session is reset
                     * to an anonymous session and, if present, the "Remember me" cookie of the customer is removed.
                     * Deleting the customer record includes the customer credentials, profile, address-book
                     * with all addresses, customer payment instruments, product lists and memberships in customer groups.
                     * Orders placed by this customer won't be deleted. If the supplied customer is not a
                     * registered customer or is not logged in, the API throws an exception
                     */
                    CustomerMgr.removeCustomer(currentCustomer);
                });

                // Default redirectUrl, used to redirect the customer once this controller is done
                var redirectUrl = URLUtils.home();

                // Fire the {app.account.deletecustomer.after} hook to allow other cartridge
                // to do some logic after to the deletion (i.e. send a confirmation email to the customer)
                if (HookManager.hasHook('app.account.deletecustomer.after')) {
                    var afterHookResult = HookManager.callHook('app.account.deletecustomer.after',
                        'afterProcess',
                        customerDetails
                    );

                    // If a redirectUrl is sent back through the hook, override the default one
                    // This can be used by other cartridge to redirect the customer to different page than
                    // the home page (i.e a landing page that confirms the deletion to the customer)
                    if (!empty(afterHookResult) && !empty(afterHookResult.redirectUrl)) {
                        redirectUrl = afterHookResult.redirectUrl;
                    }
                }

                res.json({
                    success: true,
                    redirectUrl: redirectUrl.toString()
                });
            }
            next();
        }
    );
}
module.exports = server.exports();
