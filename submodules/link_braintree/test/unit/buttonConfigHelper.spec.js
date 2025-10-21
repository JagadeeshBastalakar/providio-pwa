var { expect } = require('chai');
var { buttonConfigHelperPath } = require('./path');
var { stub } = require('sinon');
require('dw-api-mock/demandware-globals');
require('babel-register')({
    plugins: ['babel-plugin-rewire']
});

let paypalDisplayNameValue;
let paypalBillingAgreementDescriptionValue;
let vaultMode;

const prefs = {
    paypalDisplayName: paypalDisplayNameValue,
    paypalBillingAgreementDescription: paypalBillingAgreementDescriptionValue,
    vaultMode: vaultMode,
    paymentMethods: {
        BRAINTREE_PAYPAL: { paymentMethodId: 'BRAINTREE_PAYPAL' },
        BRAINTREE_APPLEPAY: { paymentMethodId: 'BRAINTREE_APPLEPAY' },
        BRAINTREE_VENMO: { paymentMethodId: 'BRAINTREE_VENMO'},
        BRAINTREE_LOCAL: { paymentMethodIds: 'BRAINTREE_LOCAL' },
        BRAINTREE_GOOGLEPAY: { paymentMethodId: 'BRAINTREE_GOOGLEPAY' },
        BRAINTREE_SRC: { paymentMethodId: 'BRAINTREE_SRC' }
    },
    paypalBillingButtonConfig: {},
    isPaypalFraudToolsEnabled: false,
    isFraudToolsEnabled: true,
    checkoutFromCartUrl: 'https://www.braintreepayments.com/checkout',
    paypalIntent: 'ready',
    paypalOrderIntent: 'ready',
    vaultMode: true,
    venmoDisplayName: 'BRAINTREE_VENMO',
    googlepayDisplayName: 'BRAINTREE_GOOGLEPAY',
    googleMerchantId: 'your-merchant-id-from-google'
};
const braintreeConstants = {
    FLOW_CHECKOUT: 'FLOW_CHECKOUT',
    FLOW_VAULT: 'FLOW_VAULT',
    INTENT_TYPE_ORDER: 'INTENT_TYPE_ORDER'
};

const buttonConfigHelper = require('proxyquire').noCallThru()(buttonConfigHelperPath, {
    'dw/system/System': dw.system.System,
    'dw/system/Site': dw.system.Site,
    'dw/web/URLUtils': dw.web.URLUtils,
    'dw/web/Resource': dw.web.Resource,
    '~/cartridge/config/braintreePreferences': prefs,
    '~/cartridge/scripts/braintree/helpers/customerHelper': {},
    '~/cartridge/scripts/braintree/helpers/paymentHelper': {
        addDefaultShipping: () => {},
        getAmountPaid: basket => {
            return { 
                amountPaid: basket.amountPaid,
                currencyCode: basket.currencyCode,
                getValue: function() {
                    return this.amountPaid
                },
                getCurrencyCode: function() {
                    return this.currencyCode
                },
                valueOrNull: null
            }
        },
        createSRCImageUrl: () => 'https://SRCImageUrl',
        getSessionPaymentMethodId: () => 'defaultMethod'
    },
    '~/cartridge/scripts/util/braintreeConstants': braintreeConstants,
    '~/cartridge/scripts/braintree/braintreeAPI/braintreeBusinessLogic': {}
});

describe('buttonConfigHelper file', () => {
    describe('createGeneralButtonConfig', () => {
        let basket = {
            amountPaid: 10000,
            currencyCode: 'USD'
        };
        
        let clientToken = 'ssSsfs-fs33Sw-ewewrs-22ds32w';

        before(() => {
            stub(dw.web.Resource, 'msg');
            dw.web.Resource.msg.withArgs('braintree.error.CLIENT_REQUEST_TIMEOUT', 'locale', null).returns('Request timed out waiting for a reply.');
            dw.web.Resource.msg.withArgs('braintree.error.CLIENT_GATEWAY_NETWORK', 'locale', null).returns('Cannot contact the gateway at this time.');
            dw.web.Resource.msg.withArgs('braintree.error.CLIENT_REQUEST_ERROR', 'locale', null).returns('There was a problem with your request.');
            dw.web.Resource.msg.withArgs('braintree.error.CLIENT_MISSING_GATEWAY_CONFIGURATION', 'locale', null).returns('Missing gatewayConfiguration.');
            stub(dw.web.URLUtils, 'url');
            dw.web.URLUtils.url.withArgs('Braintree-GetOrderInfo').returns('https://www.braintreepayments.com/order/sssdfswwsdsww2');
            stub(customer,'isAuthenticated');
            customer.isAuthenticated.returns(false);
        });
        after(() => {
            dw.web.Resource.msg.restore();
            dw.web.URLUtils.url.restore();
            customer.isAuthenticated.restore();
        });

        it('response type should be equal -> object', () => {
            expect(buttonConfigHelper.createGeneralButtonConfig(basket, clientToken)).to.be.a('object');
        });
        it('response object should have properties -> clientToken, messages, options, getOrderInfoUrl, paymentMethodName, isBuyerAuthenticated, sessionPaymentMethodId', () => {
            expect(buttonConfigHelper.createGeneralButtonConfig(basket, clientToken)).to.have.keys('clientToken', 'messages', 'options', 'getOrderInfoUrl', 'isBuyerAuthenticated', 'sessionPaymentMethodId');
        });
    });

    describe('createBraintreePayPalButtonConfig', () => {
        let basket = {
            amountPaid: 10000
        };
        let clientToken = 'ssSsfs-fs33Sw-ewewrs-22ds32w';
        let currentFlow;

        before(() => {
            stub(dw.system.Site, 'getCurrent');
            dw.system.Site.getCurrent.returns({
                getDefaultLocale: () => 'US'
            });
            stub(dw.web.Resource, 'msg');
            dw.web.Resource.msg.withArgs('braintree.error.PAYPAL_ACCOUNT_TOKENIZATION_FAILED', 'locale', null).returns('PayPal tokenization failed.');
            dw.web.Resource.msg.withArgs('braintree.error.PAYPAL_INVALID_PAYMENT_OPTION', 'locale', null).returns('PayPal payment options are invalid.');
            dw.web.Resource.msg.withArgs('braintree.error.PAYPAL_FLOW_FAILED', 'locale', null).returns('Unable to initialize PayPal flow. Are your options correct?');
            dw.web.Resource.msg.withArgs('braintree.error.PAYPAL_BROWSER_NOT_SUPPORTED', 'locale', null).returns('Browser is not supported.');
            dw.web.Resource.msg.withArgs('braintree.error.CUSTOM_PAYPAL_ZERO_AMOUNT_ERROR', 'locale', null).returns('Order total 0 is not allowed for PayPal.');
            dw.web.Resource.msg.withArgs('braintree.error.PAYPAL_BILLING_ADDRESS_NOT_SUPPORTED', 'locale', null).returns('Merchant PayPal account does not support the Billing Address retrieving. Contact PayPal for details on eligibility and enabling this feature.');
            stub(dw.web.URLUtils, 'url');
            dw.web.URLUtils.url.withArgs('Checkout-Begin', 'stage', 'placeOrder').returns('https://www.braintreepayments.com/order/sssdfswwsdsww2');
            stub(buttonConfigHelper, 'createGeneralButtonConfig');
            buttonConfigHelper.createGeneralButtonConfig.returns({ 
                clientToken: 'ssSsfs-fs33Sw-ewewrs-22ds32w',
                messages: { 
                    CLIENT_REQUEST_TIMEOUT: 'Request timed out waiting for a reply.',
                    CLIENT_GATEWAY_NETWORK: 'Cannot contact the gateway at this time.',
                    CLIENT_REQUEST_ERROR: 'There was a problem with your request.',
                    CLIENT_MISSING_GATEWAY_CONFIGURATION: 'Missing gatewayConfiguration.'
                },
                options: { amount: 10000, currency: 'USD' },
                getOrderInfoUrl: 'https://www.braintreepayments.com/order/sssdfswwsdsww2'
            });
        });
        after(() => {
            dw.system.Site.getCurrent.restore();
            dw.web.Resource.msg.restore();
            dw.web.URLUtils.url.restore();
            buttonConfigHelper.createGeneralButtonConfig.restore();
        });

        describe('If currentFlow === braintreeConstants.FLOW_CHECKOUT', () => {
            before(() => {
                currentFlow = 'FLOW_CHECKOUT';
                vaultMode = true;
            });
            
            it('response type should be equal -> object', () => {
                expect(buttonConfigHelper.createBraintreePayPalButtonConfig(basket, clientToken, currentFlow)).to.be.a('object');
            });
            it('response object should have properties -> clientToken, messages, options, getOrderInfoUrl, changePMButtonEnabled, isFraudToolsEnabled, paymentMethodName, paypalConfig, paypalHandle, redirectUrl', () => {
                expect(buttonConfigHelper.createGeneralButtonConfig(basket, clientToken)).to.have.keys('clientToken', 'messages', 'options', 'getOrderInfoUrl', 'changePMButtonEnabled', 'isFraudToolsEnabled', 'paymentMethodName', 'paypalConfig', 'paypalHandle', 'redirectUrl', 'vaultModeEnabled');
            });
        });

        describe('If currentFlow === braintreeConstants.FLOW_CHECKOUT', () => {
            before(() => {
                currentFlow = 'FLOW_ORDER';
            });
            
            it('response type should be equal -> object', () => {
                expect(buttonConfigHelper.createBraintreePayPalButtonConfig(basket, clientToken, currentFlow)).to.be.a('object');
            });
            it('response object should have properties -> clientToken, messages, options, getOrderInfoUrl, changePMButtonEnabled, isFraudToolsEnabled, paymentMethodName, paypalConfig, paypalHandle, redirectUrl', () => {
                expect(buttonConfigHelper.createGeneralButtonConfig(basket, clientToken)).to.have.keys('clientToken', 'messages', 'options', 'getOrderInfoUrl', 'changePMButtonEnabled', 'isFraudToolsEnabled', 'paymentMethodName', 'paypalConfig', 'paypalHandle', 'redirectUrl', 'vaultModeEnabled');
            });
        });
    });

    describe('createBraintreeApplePayButtonConfig', () => {
        let basket = {
            amountPaid: 10000
        };
        let clientToken = 'ssSsfs-fs33Sw-ewewrs-22ds32w';
        let currentFlow;
        let responseObj;
        before(() => {
            stub(buttonConfigHelper, 'createGeneralButtonConfig');
            buttonConfigHelper.createGeneralButtonConfig.returns({ 
                clientToken: 'ssSsfs-fs33Sw-ewewrs-22ds32w',
                messages: { 
                    CLIENT_REQUEST_TIMEOUT: 'Request timed out waiting for a reply.',
                    CLIENT_GATEWAY_NETWORK: 'Cannot contact the gateway at this time.',
                    CLIENT_REQUEST_ERROR: 'There was a problem with your request.',
                    CLIENT_MISSING_GATEWAY_CONFIGURATION: 'Missing gatewayConfiguration.'
                },
                options: { amount: 10000, currency: 'USD' },
                getOrderInfoUrl: 'https://www.braintreepayments.com/order/sssdfswwsdsww2'
            });
        });
        after(() => {
            buttonConfigHelper.createGeneralButtonConfig.restore();
        });

        describe('If currentFlow !== braintreeConstants.PAGE_FLOW_CART', () => {
            before(() => {
                currentFlow = 'PAGE_FLOW_PDP';
                responseObj = { clientToken: 'ssSsfs-fs33Sw-ewewrs-22ds32w',
                    messages: {
                        CLIENT_REQUEST_TIMEOUT: 'Request timed out waiting for a reply.',
                        CLIENT_GATEWAY_NETWORK: 'Cannot contact the gateway at this time.',
                        CLIENT_REQUEST_ERROR: 'There was a problem with your request.',
                        CLIENT_MISSING_GATEWAY_CONFIGURATION: 'Missing gatewayConfiguration.' 
                    },
                    isRequiredBillingContactFields: true,
                    isRequiredShippingContactFields: false,
                    options: { amount: 10000, currency: 'USD', displayName: undefined },
                    getOrderInfoUrl: 'https://www.braintreepayments.com/order/sssdfswwsdsww2',
                    paymentMethodName: 'BRAINTREE_APPLEPAY',
                    isFraudToolsEnabled: false 
                }
            });
            it('response type should be equal -> object', () => {
                expect(buttonConfigHelper.createBraintreeApplePayButtonConfig(basket, clientToken, currentFlow)).to.be.a('object');
            });
            it('response object should be deep equal -> responseObj', () => {
                expect(buttonConfigHelper.createBraintreeApplePayButtonConfig(basket, clientToken, currentFlow)).deep.equal(responseObj);
            });
        });
    });

    describe('createBraintreeVenmoButtonConfig', () => {
        let basket = {
            amountPaid: 10000
        };
        let clientToken = 'ssSsfs-fs33Sw-ewewrs-22ds32w';
        let responseObj;
        before(() => {
            stub(dw.web.Resource, 'msg');
            dw.web.Resource.msg.withArgs('braintree.error.VENMO_ZERO_AMOUNT_ERROR', 'locale', null).returns('Order total 0 is not allowed for Venmo.');
            stub(buttonConfigHelper, 'createGeneralButtonConfig');
            buttonConfigHelper.createGeneralButtonConfig.returns({ 
                clientToken: 'ssSsfs-fs33Sw-ewewrs-22ds32w',
                messages: { 
                    CLIENT_REQUEST_TIMEOUT: 'Request timed out waiting for a reply.',
                    CLIENT_GATEWAY_NETWORK: 'Cannot contact the gateway at this time.',
                    CLIENT_REQUEST_ERROR: 'There was a problem with your request.',
                    CLIENT_MISSING_GATEWAY_CONFIGURATION: 'Missing gatewayConfiguration.'
                },
                options: { amount: 10000, currency: 'USD' },
                getOrderInfoUrl: 'https://www.braintreepayments.com/order/sssdfswwsdsww2'
            });
            responseObj = { 
                clientToken: 'ssSsfs-fs33Sw-ewewrs-22ds32w',
                messages: { 
                    CLIENT_REQUEST_TIMEOUT: 'Request timed out waiting for a reply.',
                    CLIENT_GATEWAY_NETWORK: 'Cannot contact the gateway at this time.',
                    CLIENT_REQUEST_ERROR: 'There was a problem with your request.',
                    CLIENT_MISSING_GATEWAY_CONFIGURATION: 'Missing gatewayConfiguration.',
                    VENMO_ZERO_AMOUNT_ERROR: 'Order total 0 is not allowed for Venmo.' 
                },
                options: { 
                    amount: 10000,
                    currency: 'USD',
                    displayName: 'BRAINTREE_VENMO'
                },
                getOrderInfoUrl: 'https://www.braintreepayments.com/order/sssdfswwsdsww2',
                paymentMethodName: 'BRAINTREE_VENMO' 
            }
        });
        after(() => {
            buttonConfigHelper.createGeneralButtonConfig.restore();
            dw.web.Resource.msg.restore();
        });

        it('response type should be equal -> object', () => {
            expect(buttonConfigHelper.createBraintreeVenmoButtonConfig(basket, clientToken)).to.be.a('object');
        });
        it('response object should be deep equal -> responseObj', () => {
            expect(buttonConfigHelper.createBraintreeVenmoButtonConfig(basket, clientToken)).deep.equal(responseObj);
        });
    });

    describe('createBraintreeLocalPaymentMethodButtonConfig', () => {
        let basket = {
            amountPaid: 10000
        };
        let clientToken = 'ssSsfs-fs33Sw-ewewrs-22ds32w';
        let responseObj;
        before(() => {
            stub(buttonConfigHelper, 'createGeneralButtonConfig');
            buttonConfigHelper.createGeneralButtonConfig.returns({ 
                clientToken: 'ssSsfs-fs33Sw-ewewrs-22ds32w',
                messages: { 
                    CLIENT_REQUEST_TIMEOUT: 'Request timed out waiting for a reply.',
                    CLIENT_GATEWAY_NETWORK: 'Cannot contact the gateway at this time.',
                    CLIENT_REQUEST_ERROR: 'There was a problem with your request.',
                    CLIENT_MISSING_GATEWAY_CONFIGURATION: 'Missing gatewayConfiguration.'
                },
                options: { amount: 10000, currency: 'USD' },
                getOrderInfoUrl: 'https://www.braintreepayments.com/order/sssdfswwsdsww2'
            });
            stub(dw.web.URLUtils, 'url');
            dw.web.URLUtils.url.withArgs('Braintree-PaymentConfirm').returns('https://www.braintreepayments.com/order/paymentConfirm');
            stub(dw.web.URLUtils, 'https');
            dw.web.URLUtils.https.withArgs('Braintree-FallbackProcess').returns('https://www.braintreepayments.com/order/fallbackProcess');
            responseObj = { 
                clientToken: 'ssSsfs-fs33Sw-ewewrs-22ds32w',
                messages: { 
                    CLIENT_REQUEST_TIMEOUT: 'Request timed out waiting for a reply.',
                    CLIENT_GATEWAY_NETWORK: 'Cannot contact the gateway at this time.',
                    CLIENT_REQUEST_ERROR: 'There was a problem with your request.',
                    CLIENT_MISSING_GATEWAY_CONFIGURATION: 'Missing gatewayConfiguration.' 
                },
                options: { amount: 10000, currency: 'USD', displayName: '' },
                getOrderInfoUrl: 'https://www.braintreepayments.com/order/sssdfswwsdsww2',
                paymentMethodName: 'BRAINTREE_LOCAL',
                paymentConfirmUrl: 'https://www.braintreepayments.com/order/paymentConfirm',
                fallbackUrl: 'https://www.braintreepayments.com/order/fallbackProcess'
            }
        });
        after(() => {
            buttonConfigHelper.createGeneralButtonConfig.restore();
            dw.web.URLUtils.url.restore();
            dw.web.URLUtils.https.restore();
        });

        it('response type should be equal -> object', () => {
            expect(buttonConfigHelper.createBraintreeLocalPaymentMethodButtonConfig(basket, clientToken)).to.be.a('object');
        });
        it('response object should be deep equal -> responseObj', () => {
            expect(buttonConfigHelper.createBraintreeLocalPaymentMethodButtonConfig(basket, clientToken)).deep.equal(responseObj);
        });
    });

    describe('createBraintreeGooglePayButtonConfig', () => {
        let basket = {
            amountPaid: 10000
        };
        let clientToken = 'ssSsfs-fs33Sw-ewewrs-22ds32w';
        let currentFlow = 'PAGE_FLOW_CART';
        let responseObj;
        before(() => {
            buttonConfigHelper.__set__('getInstanceType', () => {
                return 'PROD';
            });

            stub(buttonConfigHelper, 'createGeneralButtonConfig');
            buttonConfigHelper.createGeneralButtonConfig.returns({ 
                clientToken: 'ssSsfs-fs33Sw-ewewrs-22ds32w',
                messages: { 
                    CLIENT_REQUEST_TIMEOUT: 'Request timed out waiting for a reply.',
                    CLIENT_GATEWAY_NETWORK: 'Cannot contact the gateway at this time.',
                    CLIENT_REQUEST_ERROR: 'There was a problem with your request.',
                    CLIENT_MISSING_GATEWAY_CONFIGURATION: 'Missing gatewayConfiguration.'
                },
                options: { amount: 10000, currency: 'USD' },
                getOrderInfoUrl: 'https://www.braintreepayments.com/order/sssdfswwsdsww2'
            });

            responseObj = {
                clientToken: 'ssSsfs-fs33Sw-ewewrs-22ds32w',
                messages: {
                    CLIENT_REQUEST_TIMEOUT: 'Request timed out waiting for a reply.',
                    CLIENT_GATEWAY_NETWORK: 'Cannot contact the gateway at this time.',
                    CLIENT_REQUEST_ERROR: 'There was a problem with your request.',
                    CLIENT_MISSING_GATEWAY_CONFIGURATION: 'Missing gatewayConfiguration.'
                },
                options: {
                    amount: 10000,
                    currency: 'USD',
                    displayName: 'BRAINTREE_GOOGLEPAY',
                    isShippingAddressRequired: false
                },
                getOrderInfoUrl: 'https://www.braintreepayments.com/order/sssdfswwsdsww2',
                paymentMethodName: 'BRAINTREE_GOOGLEPAY',
                isFraudToolsEnabled: true,
                googleMerchantId: 'your-merchant-id-from-google',
                instanceType: 'PROD'
            } 
        });
        after(() => {
            buttonConfigHelper.__ResetDependency__('getInstanceType', () => {
                return null;
            });
            buttonConfigHelper.createGeneralButtonConfig.restore();
        });
        
        it('response type should be equal -> object', () => {
            expect(buttonConfigHelper.createBraintreeGooglePayButtonConfig(basket, clientToken, currentFlow)).to.be.a('object');
        });
        it('response object should be deep equal -> responseObj', () => {
            expect(buttonConfigHelper.createBraintreeGooglePayButtonConfig(basket, clientToken, currentFlow)).deep.equal(responseObj);
        });
    });

    describe('createBraintreeSrcButtonConfig', () => {
        let basket = {
            amountPaid: 10000
        };
        let clientToken = 'ssSsfs-fs33Sw-ewewrs-22ds32w';
        let currentFlow = 'FLOW_CHECKOUT';
        let responseObj;
        before(() => {
            stub(buttonConfigHelper, 'createGeneralButtonConfig');
            buttonConfigHelper.createGeneralButtonConfig.returns({ 
                clientToken: 'ssSsfs-fs33Sw-ewewrs-22ds32w',
                messages: { 
                    CLIENT_REQUEST_TIMEOUT: 'Request timed out waiting for a reply.',
                    CLIENT_GATEWAY_NETWORK: 'Cannot contact the gateway at this time.',
                    CLIENT_REQUEST_ERROR: 'There was a problem with your request.',
                    CLIENT_MISSING_GATEWAY_CONFIGURATION: 'Missing gatewayConfiguration.'
                },
                options: { amount: 10000, currency: 'USD' },
                getOrderInfoUrl: 'https://www.braintreepayments.com/order/sssdfswwsdsww2'
            });
            stub(dw.web.Resource, 'msg');
            dw.web.Resource.msg.withArgs('braintree.error.CUSTOM_SRC_ZERO_AMOUNT_ERROR', 'locale', null).returns('Order total 0 is not allowed for SRC.');
            responseObj = {
                clientToken: 'ssSsfs-fs33Sw-ewewrs-22ds32w',
                messages: {
                    CUSTOM_SRC_ZERO_AMOUNT_ERROR: 'Order total 0 is not allowed for SRC.',
                    CLIENT_REQUEST_TIMEOUT: 'Request timed out waiting for a reply.',
                    CLIENT_GATEWAY_NETWORK: 'Cannot contact the gateway at this time.',
                    CLIENT_REQUEST_ERROR: 'There was a problem with your request.',
                    CLIENT_MISSING_GATEWAY_CONFIGURATION: 'Missing gatewayConfiguration.',
                    CUSTOM_SRC_ZERO_AMOUNT_ERROR: 'Order total 0 is not allowed for SRC.' 
                },
                options: { 
                    amount: 10000,
                    currency: 'USD',
                    isShippingAddressRequired: false 
                },
                getOrderInfoUrl: 'https://www.braintreepayments.com/order/sssdfswwsdsww2',
                paymentMethodName: 'BRAINTREE_SRC',
                isFraudToolsEnabled: true,
                SRCImageUrl: 'https://SRCImageUrl',
                settings: undefined,
                isNeedHideContinueButton: true 
            }
        });
        after(() => {
            buttonConfigHelper.createGeneralButtonConfig.restore();
            dw.web.Resource.msg.restore();
        });
        
        it('response type should be equal -> object', () => {
            expect(buttonConfigHelper.createBraintreeSrcButtonConfig(basket, clientToken, currentFlow)).to.be.a('object');
        });
        it('response object should be deep equal -> responseObj', () => {
            expect(buttonConfigHelper.createBraintreeSrcButtonConfig(basket, clientToken, currentFlow)).deep.equal(responseObj);
        });
    });
});
