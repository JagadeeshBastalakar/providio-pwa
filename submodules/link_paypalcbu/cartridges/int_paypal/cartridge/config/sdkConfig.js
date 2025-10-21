const allowedCurrencies = [
    'AUD',
    'BRL',
    'CAD',
    'CZK',
    'EUR',
    'HKD',
    'HUF',
    'INR',
    'ILS',
    'JPY',
    'MYR',
    'MXN',
    'TWD',
    'NZD',
    'NOK',
    'PHP',
    'PLN',
    'GBP',
    'RUB',
    'SGD',
    'THB',
    'USD'
];

var smartButtonStyles = function () {
    var buttonStyles = {
        billing: {},
        cart: {},
        pdp: {},
        minicart: {}
    };
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
    var PP_API_Smart_Button_Styles = corePreferences.getPreference('PP_API_Smart_Button_Styles');
    if (PP_API_Smart_Button_Styles) {
        buttonStyles = JSON.parse(PP_API_Smart_Button_Styles);
    }

    return buttonStyles;
};

const disableFunds = [
    'sepa',
    'bancontact',
    'eps',
    'giropay',
    'ideal',
    'mybank',
    'p24',
    'sofort'
];

const paypalStaticImageLink = 'https://www.paypalobjects.com/webstatic/en_US/i/buttons/checkout-logo-large.png';
const connectWithPaypalStaticImageLink = 'https://www.paypalobjects.com/webstatic/en_US/developer/docs/login/connectwithpaypalbutton.png';

module.exports = {
    disableFunds: disableFunds,
    paypalStaticImageLink: paypalStaticImageLink,
    connectWithPaypalStaticImageLink: connectWithPaypalStaticImageLink,
    allowedCurrencies: allowedCurrencies,
    paypalBillingButtonConfig: { style: smartButtonStyles.billing },
    paypalCartButtonConfig: { style: smartButtonStyles.cart },
    paypalPdpButtonConfig: { style: smartButtonStyles.pdp },
    paypalMinicartButtonConfig: { style: smartButtonStyles.minicart }
};
