var { expect } = require('chai');
var { braintreePaypalPath } = require('./path');
var { stub } = require('sinon');
require('dw-api-mock/demandware-globals');
require('babel-register')({
    plugins: ['babel-plugin-rewire']
});

var paypalOrderIntentValue;
let isSessionPayPalAccountUsedResponse;
let creditCardToken;

const prefs = {
    paypalDescriptorName: 'paypalDescriptorName',
    isPaypalFraudToolsEnabled: false,
    vaultMode: true,
    paymentMethods: {
        BRAINTREE_PAYPAL: { paymentMethodId: 'BRAINTREE_PAYPAL' }
    },
    paypalOrderIntent: paypalOrderIntentValue
};

const braintreePaypal = require('proxyquire').noCallThru()(braintreePaypalPath, {
    'dw/order/OrderMgr': dw.order.OrderMgr,
    'dw/order/PaymentMgr': dw.order.PaymentMgr,
    'dw/system/Transaction': dw.system.Transaction,
    '~/cartridge/scripts/braintree/helpers/paymentHelper': {
        getAmountPaid: () => {},
        deleteBraintreePaymentInstruments: () => {},
        getLogger: () => {
            return{
                error: err => err 
            }
        },
        handleErrorCode: () => {}
    },
    '~/cartridge/scripts/braintree/braintreeAPI/braintreeBusinessLogic': {
        createPaymentMethod: () => '123456-eeqsdW-14ds74-dww45E'
    },
    '~/cartridge/config/braintreePreferences': prefs,
    '~/cartridge/scripts/hooks/payment/processor/processorHelper': {
        saveGeneralTransactionData: () => {},
        createBaseSaleTransactionData: (order, paymentInstrument, prefs) => {
            return {
                order: order,
                paymentInstrument: paymentInstrument,
                prefs: prefs
            }
        },
        verifyTransactionStatus: () => {},
        savePaypalAccount: () => {},
        isSessionPayPalAccountUsed: () => isSessionPayPalAccountUsedResponse
    },
    '~/cartridge/scripts/braintree/helpers/customerHelper': {
        getPaypalCustomerPaymentInstrumentByEmail: () => {},
        getCustomerPaymentInstruments: () => {},
        setBraintreeDefaultCard: () => {},
        clearDefaultProperty: () => {},
        getSavedPayPalPaymentInstrumentByUUID: () => {
            return {
                creditCardToken: creditCardToken
            }
        }
    },
    '*/cartridge/models/btGraphQLSdk': () => {
        return {
            createTransaction: () => {
                return {
                    transaction: { 
                        paymentMethod: 'BRAINTREE_TEST',
                        paymentMethodSnapshot: { 
                            payer: { email: 'jj@gmail.com' }
                        }
                    },
                    billingAgreementWithPurchasePaymentMethod: 'Billing Agreement'
                }
            }
        }
    }
});

describe('braintreePaypal file', () => {
    describe('createSaleTransactionData', () => {
        const createSaleTransactionData = braintreePaypal.__get__('createSaleTransactionData');
        const order = {};
        let paymentInstrument;

        describe('If paymentInstrument.custom.braintreePaymentMethodNonce !== null, aymentInstrument.creditCardToken !== null and prefs.isPaypalFraudToolsEnabled === false', () => {
            before(() => {
                paymentInstrument = { 
                    custom: { braintreePaymentMethodNonce: 'braintreePaymentMethodNonce' },
                    creditCardToken: 'creditCardToken'
                };
            });

            it('response type should be equal -> object', () => {
                expect(createSaleTransactionData(order, paymentInstrument)).to.be.a('object');
            });
            it('response object should consist property -> descriptor', () => {
                expect(createSaleTransactionData(order, paymentInstrument)).has.property('descriptor');
            });
            it('response object property descriptor should be deep equal -> { name: "paypalDescriptorName" }', () => {
                expect(createSaleTransactionData(order, paymentInstrument).descriptor).deep.equal({name: 'paypalDescriptorName'});
            });
            it('response object should consist property -> isPaypal', () => {
                expect(createSaleTransactionData(order, paymentInstrument)).has.property('isPaypal');
            });
            it('response object property isPaypal should be equal -> true', () => {
                expect(createSaleTransactionData(order, paymentInstrument).isPaypal).equal(true);
            });
            it('response object should has not property -> deviceData', () => {
                expect(createSaleTransactionData(order, paymentInstrument)).has.not.property('deviceData');
            });
        });

        describe('If paymentInstrument.custom.braintreePaymentMethodNonce !== null, aymentInstrument.creditCardToken !== null and prefs.isPaypalFraudToolsEnabled === false', () => {
            before(() => {
                paymentInstrument = { 
                    custom: { braintreePaymentMethodNonce: 'braintreePaymentMethodNonce' },
                    creditCardToken: 'creditCardToken'
                };
                prefs.paypalDescriptorName = null;
            });
            after(() => {
                prefs.paypalDescriptorName = 'paypalDescriptorName';
            });
            
            it('response type should be equal -> object', () => {
                expect(createSaleTransactionData(order, paymentInstrument)).to.be.a('object');
            });
            it('response object should consist property -> descriptor', () => {
                expect(createSaleTransactionData(order, paymentInstrument)).has.property('descriptor');
            });
            it('response object property descriptor should be deep equal -> { name: "" }', () => {
                expect(createSaleTransactionData(order, paymentInstrument).descriptor).deep.equal({name: ''});
            });
        });

        describe('If paymentInstrument.custom.braintreePaymentMethodNonce !== null, aymentInstrument.creditCardToken !== null and prefs.isPaypalFraudToolsEnabled === true', () => {
            before(() => {
                paymentInstrument = { 
                    custom: { braintreePaymentMethodNonce: 'braintreePaymentMethodNonce', braintreeFraudRiskData: 'low' },
                    creditCardToken: 'creditCardToken'
                };
                prefs.isPaypalFraudToolsEnabled = true;
            });

            it('response type should be equal -> object', () => {
                expect(createSaleTransactionData(order, paymentInstrument)).to.be.a('object');
            });
            it('response object should consist property -> descriptor', () => {
                expect(createSaleTransactionData(order, paymentInstrument)).has.property('descriptor');
            });
            it('response object property descriptor should be deep equal -> { name: "paypalDescriptorName" }', () => {
                expect(createSaleTransactionData(order, paymentInstrument).descriptor).deep.equal({name: 'paypalDescriptorName'});
            });
            it('response object should consist property -> isPaypal', () => {
                expect(createSaleTransactionData(order, paymentInstrument)).has.property('isPaypal');
            });
            it('response object property isPaypal should be equal -> true', () => {
                expect(createSaleTransactionData(order, paymentInstrument).isPaypal).equal(true);
            });
            it('response object should has not property -> deviceData', () => {
                expect(createSaleTransactionData(order, paymentInstrument)).has.property('deviceData');
            });
            it('response object property deviceData should be equal -> low', () => {
                expect(createSaleTransactionData(order, paymentInstrument).deviceData).equal('low');
            });
        });
    });

    describe('createPaypalBillingAddress', () => {
        const resposeObj = {
            firstName: 'Carl',
            lastName: 'Glassman',
            countryCodeAlpha2: 'USA',
            locality: 'Seattle',
            streetAddress: '5039 Ryder Avenue',
            extendedAddress: '5039 Ryder Avenue, Seattle, Washington, USA',
            postalCode: '98109',
            region: 'WA',
            phone: '425-325-0320'
        };
        const createPaypalBillingAddress = braintreePaypal.__get__('createPaypalBillingAddress');
        const order = {
            getBillingAddress: () => {
                return{    
                    getFirstName: () => 'Carl',
                    getLastName: () => 'Glassman',
                    getCountryCode: () => {
                        return { value: 'USA' }
                    },
                    getCity: () => 'Seattle',
                    getAddress1: () => '5039 Ryder Avenue',
                    getAddress2: () => '5039 Ryder Avenue, Seattle, Washington, USA',
                    getPostalCode: () => '98109',
                    getStateCode: () => 'WA',
                    getPhone: () => '425-325-0320'
                }
            }
        };
        
        it('response type should be equal -> object', () => {
            expect(createPaypalBillingAddress(order)).to.be.a('object');
        });
        it('response object should be deep equal -> responseObj', () => {
            expect(createPaypalBillingAddress(order)).deep.equal(resposeObj);
        });
    });

    describe('saveTransactionData', () => {
        const saveTransactionData = braintreePaypal.__get__('saveTransactionData');
        let orderRecord = {};
        let paymentInstrumentRecord = { creditCardToken: '14dsA4- eeqsdW-14ds74-dww45E' };
        let response = {
            transaction: { paymentMethod: null },
            billingAgreementWithPurchasePaymentMethod: null
        };

        describe('If paypalPaymentMethodData === null and paymentInstrumentRecord.creditCardToken !== null', () => {
            it('response should be equal -> undefined', () => {
                expect(saveTransactionData(orderRecord, paymentInstrumentRecord, response)).equal(undefined);
            });
        });

        describe('If paypalPaymentMethodData !== null and paymentInstrumentRecord.creditCardToken !== null', () => {
            before(() => {
                response.billingAgreementWithPurchasePaymentMethod = 'BRAINTREE_TEST';
            });
            after(() => {
                response.billingAgreementWithPurchasePaymentMethod = null;
            });
            it('response should be equal -> undefined', () => {
                expect(saveTransactionData(orderRecord, paymentInstrumentRecord, response)).equal(undefined);
            });
        });
    });

    describe('mainFlow', () => {
        const mainFlow = braintreePaypal.__get__('mainFlow');
        let order;
        let paymentInstrument = {
            custom: { braintreeSaveCreditCard: true }
        };
        before(() => {
            braintreePaypal.__set__('createSaleTransactionData', () => {
                return {}
            });
            braintreePaypal.__set__('saveTransactionData', () => {
                return true;
            })
        });
        after(() => {
            braintreePaypal.__ResetDependency__('createSaleTransactionData', () => {
                return undefined;
            });
            braintreePaypal.__ResetDependency__('saveTransactionData', () => {
                return undefined;
            });
        });

        describe('If customer.authenticated === false', () => {
            const responseObj = { 
                paypalData: {
                    billingAgreementWithPurchasePaymentMethod: 'Billing Agreement',
                    transaction: {
                        paymentMethod: 'BRAINTREE_TEST',
                        paymentMethodSnapshot: {
                            payer: {
                                email: 'jj@gmail.com'
                            }
                        }
                    }
                }     
            };

            before(() => {
                customer.authenticated = false;
            });
            it('response type should be equal -> object', () => {
                expect(mainFlow(order, paymentInstrument)).to.be.a('object');
            });
            it('response should be deep equal -> responseObj', () => {
                expect(mainFlow(order, paymentInstrument)).deep.equal(responseObj);
            });
        });

        describe('If customer.authenticated === true', () => {
            const responseObj = { 
                paypalData: {
                    billingAgreementWithPurchasePaymentMethod: 'Billing Agreement',
                    transaction: {
                        paymentMethod: 'BRAINTREE_TEST',
                        paymentMethodSnapshot: {
                            payer: {
                                email: 'jj@gmail.com'
                            }
                        }
                    }
                }     
            };

            before(() => {
                customer.authenticated = true;
            });
            it('response type should be equal -> object', () => {
                expect(mainFlow(order, paymentInstrument)).to.be.a('object');
            });
            it('response should be deep equal -> responseObj', () => {
                expect(mainFlow(order, paymentInstrument)).deep.equal(responseObj);
            });
        });
    });

    describe('intentOrderFlow', () => {
        const intentOrderFlow = braintreePaypal.__get__('intentOrderFlow');
        let order = {
            custom: { 
                isBraintree: null,
                isBraintreeIntentOrder: null
            }
        };
        let paymentInstrument = { 
            creditCardToken: '14dsA4-eeqsdW-14ds74-dww45E',
            custom: { braintreeFraudRiskData: 'low' }
        };

        describe('If paymentInstrument.creditCardToken !== null', () => {
            it('response should be equal -> undefined', () => {
                expect(intentOrderFlow(order, paymentInstrument)).equal(undefined);
            }); 
        });

        describe('If paymentInstrument.creditCardToken === null', () => {
            before(() => {
                paymentInstrument.creditCardToken = null;
            });
            it('response should be equal -> undefined', () => {
                expect(intentOrderFlow(order, paymentInstrument)).equal(undefined);
            }); 
        });
    });

    describe('authorizeFailedFlow', () => {
        const authorizeFailedFlow = braintreePaypal.__get__('authorizeFailedFlow');
        const order = {
            custom: { isBraintree: null }
        };
        const paymentInstrument = { 
            custom: { braintreeFailReason: null }
        };
        const braintreeError = 'Some error reason';
        
        it('response type should be equal -> object', () => {
            expect(authorizeFailedFlow(order, paymentInstrument, braintreeError)).to.be.a('object');
        });
        it('response object should consist property -> error', () => {
            expect(authorizeFailedFlow(order, paymentInstrument, braintreeError)).has.property('error');
        });
        it('response object property error type should be equal -> boolean', () => {
            expect(authorizeFailedFlow(order, paymentInstrument, braintreeError).error).to.be.a('boolean');
        });
        it('response object property error should be equal -> true', () => {
            expect(authorizeFailedFlow(order, paymentInstrument, braintreeError).error).equal(true);
        });
    });

    describe('Handle', () => {
        let basket = { 
            createPaymentInstrument: (methodName, amountPaid) => {
                return {
                    paymentTransaction: { setPaymentProcessor: paymentProcessor => paymentProcessor },
                    custom: { 
                        braintreeFraudRiskData: null,
                        braintreeSaveCreditCard: null,
                        braintreePaypalEmail: null,
                        braintreePaymentMethodNonce: null  
                    }
                }
            },
            getCustomerEmail: () => 'jj@gmail.com'
        };
        before(() => {
            stub(dw.order.PaymentMgr, 'getPaymentMethod').withArgs('BRAINTREE_PAYPAL').returns({ getPaymentProcessor: () => 'BRAINTREE_PAYPAL'});
        });
        after(() =>{
            dw.order.PaymentMgr.getPaymentMethod.restore();
        });

        describe('If isSessionAccountUsed exist, customer.authenticated === false', () => {
            before(() => {
                request = {
                    httpParameterMap: { 
                    fromCart: { booleanValue: true },
                    braintreePaypalRiskData: { stringValue: 'low' },
                    braintreePaypalEmail: { stringValue: 'jj_primery@gmail.com' },
                    braintreePaypalNonce: { stringValue: 'Dadsw1-SDdw2q-fdzs33- DW32ww' },
                    braintreePaypalFundingSource: { stringValue: 'paypal' }
                    },
                    session: { currency: { currencyCode: 'USD' } }  
                };
                isSessionPayPalAccountUsedResponse = true;
                session.forms = {
                    billing: {
                        paymentMethod: { value: 'BRAINTREE_PAYPAL' }
                    }
                };
            });
    
            it('response type should be equal -> object', () => {
                expect(braintreePaypal.Handle(basket)).to.be.a('object');
            });
            it('response object should consist property -> success', () => {
                expect(braintreePaypal.Handle(basket)).has.property('success');
            });
            it('response property success should be equal -> true', () => {
                expect(braintreePaypal.Handle(basket).success).equal(true);
            });
        });

        describe('If isSessionAccountUsed === false, customer.authenticated === true', () => {
            before(() => {
                request.httpParameterMap = { 
                    fromCart: { booleanValue: true },
                    braintreePaypalRiskData: { stringValue: 'low' },
                    braintreePaypalEmail: { stringValue: 'jj_primery@gmail.com' },
                    braintreePaypalNonce: { stringValue: 'Dadsw1-SDdw2q-fdzs33-DW32ww' },
                    braintreePaypalFundingSource: { stringValue: 'paypal' }
                };
                isSessionPayPalAccountUsedResponse = false;
                creditCardToken = null;
                session.forms = {
                    billing: {
                        paymentMethod: { value: 'BRAINTREE_PAYPAL' }
                    }
                };
                customer.authenticated === true;
            });
            it('response type should be equal -> object', () => {
                expect(braintreePaypal.Handle(basket)).to.be.a('object');
            });
            it('response object should consist property -> error', () => {
                expect(braintreePaypal.Handle(basket)).has.property('error');
            });
            it('response property error should be equal -> true', () => {
                expect(braintreePaypal.Handle(basket).error).equal(true);
            });
        });

        describe('If isSessionAccountUsed === false, customer.authenticated === false', () => {
            before(() => {
                request.httpParameterMap = { 
                    fromCart: { booleanValue: true },
                    braintreePaypalRiskData: { stringValue: 'low' },
                    braintreePaypalEmail: { stringValue: 'jj_primery@gmail.com' },
                    braintreePaypalNonce: { stringValue: 'Dadsw1-SDdw2q-fdzs33-DW32ww' },
                    braintreePaypalFundingSource: { stringValue: 'paypal' }
                };
                isSessionPayPalAccountUsedResponse = false;
                creditCardToken = 'csWdfe-FSfsf3-ffxfe3-fdsf22';
                session.forms = {
                    billing: {
                        paymentMethod: { value: 'BRAINTREE_PAYPAL' }
                    }
                };
                customer.authenticated = false;
            });
            it('response type should be equal -> object', () => {
                expect(braintreePaypal.Handle(basket)).to.be.a('object');
            });
            it('response object should consist property -> success', () => {
                expect(braintreePaypal.Handle(basket)).has.property('success');
            });
            it('response property success should be equal -> false', () => {
                expect(braintreePaypal.Handle(basket).success).equal(false);
            });
        });
    });

    describe('Authorize', () => {
        let orderNo; 
        let paymentInstrument;
        before(() => {
            stub(dw.order.OrderMgr, 'getOrder').returns({});
        });
        after(() =>{
            dw.order.OrderMgr.getOrder.restore();
        });

        describe('If paymentInstrument exist, paymentInstrument.getPaymentTransaction().getAmount().getValue() > 0and paypalOrderIntent === true', () => {
            before(() => {
                paymentInstrument = {
                    getPaymentTransaction: () => {
                        return { 
                            getAmount: () => {
                                return { getValue: () => 1000 }
                            }
                        }
                    }
                };
                paypalOrderIntentValue = true;
                braintreePaypal.__set__('intentOrderFlow', () => {
                    return true
                });
                braintreePaypal.__set__('authorizeFailedFlow', () => {
                    return { error: 'Some error message!' }
                });
            });

            after(() => {
                braintreePaypal.__ResetDependency__('intentOrderFlow', () => {
                    return undefined
                });
                braintreePaypal.__ResetDependency__('authorizeFailedFlow', () => {
                    return undefined
                });
            });
            it('response type should be equal -> object', () => {
                expect(braintreePaypal.Authorize(orderNo, paymentInstrument)).to.be.a('object');
            });
            it('respose object should be deep equal -> { error: "Some error message!" }', () => {
                expect(braintreePaypal.Authorize(orderNo, paymentInstrument)).deep.equal({ error: "Some error message!" });
            });
        });
    });
});