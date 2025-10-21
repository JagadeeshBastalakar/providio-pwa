'use strict';

/**
 * @namespace Address
 */
var server = require('server');
server.extend(module.superModule);

var Site = require('dw/system/Site');
var pageMetaData = require('*/cartridge/scripts/middleware/pageMetaData');
var pageMetaHelper = require('*/cartridge/scripts/helpers/pageMetaHelper');
var countriesHelpers = require('*/cartridge/scripts/helpers/countriesHelpers');

/**
 * This route is extended to handle:
 * To get the page title
 * multi-countries feature
 */
server.prepend('AddAddress', function (req, res, next) {
    pageMetaHelper.setPageMetaTags(req.pageMetaData, Site.current);

    // set state and countries options
    countriesHelpers.setCountriesAndStatesOptions(session.forms.address);
    countriesHelpers.setCountryCodeOptions(session.forms.address);
    return next();
}, pageMetaData.computedPageMetaData);

/**
 * This Route sorts the countries list.
 */
server.append('AddAddress', function (req, res, next) {
    var Locale = require('dw/util/Locale');

    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers').formFieldCountrySort;
    var viewData = res.getViewData();
    var countries = Site.getCurrent().getCustomPreferenceValue('countriesGroup');

    var addressFormCountryList = viewData.addressForm.country.options;
    var addressFormSortedCountrylist = COHelpers(addressFormCountryList, countries);
    viewData.addressForm.country.options = addressFormSortedCountrylist.sortedCountryList;
    viewData.countriesGroupListCount = addressFormSortedCountrylist.countriesGroupListCount;
    viewData.isCountriesGroupConfigured = addressFormSortedCountrylist.isValidCountriesGroup;
    var defaultLocale = Locale.getLocale(Site.getCurrent().defaultLocale);
    viewData.hideCountryCodeField = countries.includes(defaultLocale.country);
    res.setViewData(viewData);
    return next();
});

/**
 * Extended this route to get the page title
 */
server.prepend('List', function (req, res, next) {
    pageMetaHelper.setPageMetaTags(req.pageMetaData, Site.current);

    next();
}, pageMetaData.computedPageMetaData);

/**
 * This route is extended to handle:
 * To get the page title
 * multi-countries feature
 */
server.prepend('EditAddress', function (req, res, next) {
    pageMetaHelper.setPageMetaTags(req.pageMetaData, Site.current);

    // set state and countries options
    countriesHelpers.setCountriesAndStatesOptions(session.forms.address);

    return next();
}, pageMetaData.computedPageMetaData);

/**
 * Address-EditAddress : A link to edit and existing address
 * @name Base/Address-EditAddress
 * @function
 * @memberof Address
 * @param {querystringparameter} - addressId - a string used to identify the address record
 * @param {serverfunction} - append
 */

server.append('EditAddress', function (req, res, next) {
    var CustomerMgr = require('dw/customer/CustomerMgr');
    var AddressModel = require('*/cartridge/models/address');
    var Locale = require('dw/util/Locale');
    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers').formFieldCountrySort;

    var addressId = req.querystring.addressId;
    var customer = CustomerMgr.getCustomerByCustomerNumber(
        req.currentCustomer.profile.customerNo
    );
    var addressBook = customer.getProfile().getAddressBook();
    var rawAddress = addressBook.getAddress(addressId);
    var addressModel = new AddressModel(rawAddress);
    var viewData = res.getViewData();
    var hasCountryPhoneCode = false;
    var addressFormCountryList = viewData.addressForm.country.options;
    var countries = dw.system.Site.getCurrent().getCustomPreferenceValue('countriesGroup');
    var addressFormSortedCountrylist = COHelpers(addressFormCountryList, countries);
    viewData.addressForm.country.options = addressFormSortedCountrylist.sortedCountryList;

    var addressForm = viewData.addressForm;
    if (addressForm.country.options && addressForm.country.options.length) {
        addressForm.country.options.filter(function (option) {
            if (addressModel.address.countryCode.value == option.value) {
                option.selected = true;
            }
        });
    }

    if (countries.indexOf(addressModel.address.countryCode.value.toString().toUpperCase()) == -1 && !empty(addressModel.address.countryPhoneNumCode)) {
        addressForm.countryPhoneNumCode.value = addressModel.address.countryPhoneNumCode;
    }

    addressForm.countryPhoneNumCode.selectedOption = hasCountryPhoneCode;
    viewData.addressForm = addressForm;
    viewData.countriesGroupListCount = addressFormSortedCountrylist.countriesGroupListCount;
    viewData.isCountriesGroupConfigured = addressFormSortedCountrylist.isValidCountriesGroup;
    var defaultLocale = Locale.getLocale(Site.getCurrent().defaultLocale);
    viewData.defaultCountryCode = defaultLocale.country;
    viewData.hideCountryCodeField = countries.includes(defaultLocale.country) && (defaultLocale.country === addressModel.address.countryCode.value);

    res.setViewData(viewData);

    return next();
});

module.exports = server.exports();
