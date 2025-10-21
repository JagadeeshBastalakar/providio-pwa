'use strict';

/**
 * Should be executed after page footer
 * Renders a google services object in DOM. This object will be used in JavaScript
 */
exports.afterFooter = function (params) {
    var Site = require('dw/system/Site');
    var Locale = require('dw/util/Locale');

    // Pages on which maps autocomplete object will be loaded
    var googleMapApiKey = Site.getCurrent().getCustomPreferenceValue('google_MapApiKey');
    var pages = Site.getCurrent().getCustomPreferenceValue('google_Action_Endpoints');

    if (pages.indexOf(params.action) > -1) {
        var currentLocale = Locale.getLocale(request.locale);
        var currentCountry = currentLocale.country;
        var currentLanguage = currentLocale.language;

        var settings = {
            addressAutoCompleteEnabled: Site.getCurrent().getCustomPreferenceValue('google_Address_AutoComplete'),
            shippingAddressAutoComplete: Site.getCurrent().getCustomPreferenceValue('google_ShippingAddress_AutoComplete'),
            billingAddressAutoComplete: Site.getCurrent().getCustomPreferenceValue('google_BillingAddress_AutoComplete'),
            accountAddressAutoComplete: Site.getCurrent().getCustomPreferenceValue('google_AccountAddress_AutoComplete'),
            paymentAddressAutonComple: Site.getCurrent().getCustomPreferenceValue('google_PaymentAddress_AutoComplete')
        };

        return require('dw/template/ISML').renderTemplate('addressAutocomplete/googleServices', {
            settings: settings,
            googleMapApiKey: googleMapApiKey,
            currentCountry: currentCountry,
            currentLanguage: currentLanguage
        });
    }
};

