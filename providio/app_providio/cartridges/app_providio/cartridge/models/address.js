'use strict';

var base = module.superModule;

/**
 * Address class that represents an orderAddress
 * @param {dw.order.OrderAddress} addressObject - User's address
 * @constructor
 */
function address(addressObject) {
    base.call(this, addressObject);
    var phoneNumber = (this.address && this.address.phone) || '';
    if (this.address && phoneNumber.includes('+')) {
        var splitIndex = phoneNumber.indexOf(' ');
        this.address.countryPhoneNumCode = phoneNumber.substring(0, splitIndex);
        this.address.phone = phoneNumber.substring(splitIndex + 1);
    }
}

module.exports = address;
