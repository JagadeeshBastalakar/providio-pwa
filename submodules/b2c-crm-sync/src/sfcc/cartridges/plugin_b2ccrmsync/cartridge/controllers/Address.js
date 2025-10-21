'use strict';

// Initialize the middleware
var server = require('server');
server.extend(module.superModule);

/**
 * @description Extend the SaveAddress method to call the app.customer.address custom-hook.  When a
 * customer save address, synchronize the customer's latest profile updates with the Salesforce Platform.
 *
 * @param name {String} Name of the route to modify
 * @param arguments {Function} List of functions to be appended
 */
server.append('SaveAddress', function (req, res, next) {
    var collections = require('*/cartridge/scripts/util/collections');
    var Transaction = require('dw/system/Transaction');

    if (customer.isRegistered()) {
        this.on('route:BeforeComplete', function () { // eslint-disable-line no-shadow
            var viewData = res.getViewData();
            if (viewData && viewData.addressForm) {
                var addressFormObj = viewData.addressForm.toObject();
                var addressBook = customer.getProfile().getAddressBook();
                var address = addressBook.getAddress(addressFormObj.addressId)
                if (address) {
                    var actionState = ''; // b2cCRMSync endpoint action state (setAddress/ updateAddress) of a customer.
                    if (address) {
                        if (req.querystring.addressId == '' || !(address && address.custom['b2ccrm_addressId'])) {
                            actionState = 'setAddress';
                        } else {
                            actionState = 'updateAddress';
                        }

                        if (customer && customer.registered && actionState != '') {
                            var config = {address: address};
                            if (customer && customer.isAuthenticated() && require('dw/system/HookMgr').hasHook('app.customer.address')) {
                                require('dw/system/HookMgr').callHook(
                                    'app.customer.address',
                                    actionState,
                                    config
                                );
                            }
                        }
                    }
                };
            }
        });
    }

    return next();
});

module.exports = server.exports();