/* global dw request response empty */

var Site = require('dw/system/Site');
var Transaction = require('dw/system/Transaction');

/**
 * Gets client id from cache if it exists or creates it, saves to cache and returns from cache
 *
 * @returns {string} with client id
 */
function getClientId() {
    const prefsCache = require('dw/system/CacheMgr').getCache('braintreePreferences');
    const serviceName = 'int_paypal.http.rest.credit';
    var clientId = prefsCache.get('clientId');
    if (clientId) {
        return clientId
    }
    const restService = require('dw/svc/LocalServiceRegistry').createService(serviceName, {});
    clientId = restService.configuration.credential.user;
    prefsCache.put('clientId', clientId);
    return clientId;
}

/**
 * Gets active paypal credit messaging Site Pref metadata
 *
 * @returns {object} with cart, product, category enabled flag
 * */
function getBannerConfigPages() {
    const customPreferenceNaming = ['PP_Show_On_Cart', 'PP_Show_On_PDP', 'PP_Show_On_Category'];
    const customPreferenceValues = {};

    Array
        .forEach(customPreferenceNaming, function (name) {
            const value = Site.current.getCustomPreferenceValue(name);
            if (value) {
                customPreferenceValues[name.split('_')[3].toLocaleLowerCase()] = value;
            }
            return false;
        });

    return customPreferenceValues;
}

/**
 * Check if Paypal button is enabled
 * @param {string} targetPage button location value
 * @return {boolean} disabled or enabled
 */
function isPaypalButtonEnabled(targetPage) {
    var paypalButtonLocation = Site.current.getCustomPreferenceValue('BRAINTREE_PAYPAL_Button_Location').getValue();
    var displayPages = paypalButtonLocation.toLowerCase();
    if (displayPages === 'none' || !targetPage) {
        return false;
    }
    return displayPages.indexOf(targetPage) !== -1;
}

/**
 * Renders configurationBoard template with required configurations and parameters
 * */
function start() {
    const paypalSDK = 'https://www.paypal.com/sdk/js?client-id=' + getClientId() + '&components=buttons,messages';
    
    require('dw/template/ISML').renderTemplate('configurationBoard', {
        paypalSDK: paypalSDK,
        cartButtonEnabled: isPaypalButtonEnabled('cart'),
        minicartButtonEnabled: isPaypalButtonEnabled('minicart'),
        pdpButtonEnabled: isPaypalButtonEnabled('pdp'),
        savedSBLocation: request.httpParameterMap.savedButtonStyle.stringValue,
        savedBSLocation: request.httpParameterMap.savedBannerStyles.stringValue,
        savedSmartStyles: Site.current.getCustomPreferenceValue('PP_API_Smart_Button_Styles'),
        savedBanneConfigs: Site.current.getCustomPreferenceValue('PP_API_Credit_Banner_Styles'),
        bannerConfigs: getBannerConfigPages()
    });
}

/**
 * Save smart Button configuration to Custom Preference value: PP_API_Smart_Button_Styles
 *
 * sucess response: (status code 200) with redirect url
 * error response: (status code 500) with error message
 * */
function saveSmartButton() {
    var params = request.httpParameterMap;
    var data;
    var currentSmartButtonStyles;
    var smartButtonStyle;
    var jsonContentType = 'application/json';

    try {
        data = JSON.parse(Site.current.getCustomPreferenceValue('PP_API_Smart_Button_Styles'));
        currentSmartButtonStyles = data[params.location.value];

        smartButtonStyle = {
            // All nessessary styles for Drop-in
            color: params.color.value,
            shape: params.shape.value,
            label: params.label.value,
            size: params.size.value || currentSmartButtonStyles.size,
            // Mock styles. Needed to copletely fill the 'PP_API_Smart_Button_Styles' site preference
            layout: currentSmartButtonStyles.layout,
            tagline: currentSmartButtonStyles.tagline,
            height: currentSmartButtonStyles.height,
        };
        data[params.location.value] = smartButtonStyle;

        Transaction.wrap(function () {
            Site.current.setCustomPreferenceValue('PP_API_Smart_Button_Styles', JSON.stringify(data));
        });
        response.setContentType(jsonContentType);
        response.setStatus(200);
        response.writer.print(JSON.stringify({
            redirectUrl: require('dw/web/URLUtils').https('PaypalConfig-Start', 'savedButtonStyle', params.location.value).toString()
        }));
    } catch (error) {
        response.setContentType(jsonContentType);
        response.setStatus(500);
        response.writer.print(error.message);
    }
}

/**
 * Save banner configuration to Custom Preference value: PP_API_Credit_Banner_Styles
 *
 * sucess response: (status code 200) with redirect url
 * error response: (status code 500) with error message
 * */
function saveCreditBanner() {
    var params = request.httpParameterMap;
    var data;
    var bannerStyle;
    var jsonContentType = 'application/json';

    try {
        data = JSON.parse(Site.current.getCustomPreferenceValue('PP_API_Credit_Banner_Styles'));
        bannerStyle = {
            styleColor: params.styleColor.value,
            styleRatio: params.styleRatio.value,
            styleLayout: params.layout.value,
            styleTextColor: params.textColor.value,
            styleLogoPosition: params.logoPosition.value,
            styleLogoType: params.logoType.value
        };
        data[params.placement.value] = bannerStyle;

        Transaction.wrap(function () {
            Site.current.setCustomPreferenceValue('PP_API_Credit_Banner_Styles', JSON.stringify(data));
        });

        response.setContentType(jsonContentType);
        response.setStatus(200);
        response.writer.print(JSON.stringify({
            redirectUrl: require('dw/web/URLUtils').https('PaypalConfig-Start', 'savedBannerStyles', params.placement.value).toString()
        }));
    } catch (error) {
        response.setContentType(jsonContentType);
        response.setStatus(500);
        response.writer.print(error.message);
    }
}

start.public = true;
saveSmartButton.public = true;
saveCreditBanner.public = true;

exports.Start = start;
exports.SaveSmartButton = saveSmartButton;
exports.SaveCreditBanner = saveCreditBanner;
