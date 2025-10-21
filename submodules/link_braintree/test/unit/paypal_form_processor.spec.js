var { expect } = require('chai');
var { paypal_form_processorPath } = require('./path');
const proxyquire = require('proxyquire').noCallThru();
var { stub } = require('sinon');
require('dw-api-mock/demandware-globals');
require('babel-register')({
    plugins: ['babel-plugin-rewire']
});

let updateShippingAddress;
let isSavedPaypalMethod = stub();
let paidAmount = stub();
let isSessionAccount;

const paypal_form_processor = proxyquire(paypal_form_processorPath, {
    'dw/order/BasketMgr': dw.order.BasketMgr,
    'dw/web/Resource': dw.web.Resource,
    '~/cartridge/scripts/braintree/helpers/customerHelper': {
        getCustomerPaymentInstrument: () => {
            return {
                custom: { braintreePaypalAccountEmail: 'johnDow@gmail.com' }
            }
        },
        getSavedPayPalPaymentInstrumentByUUID:  savedPayPalPaymentInstrumentByUUID => {
            return {
                custom: { braintreePaypalAccountAddresses: JSON.stringify(savedPayPalPaymentInstrumentByUUID.custom.braintreePaypalAccountAddresses) }
            }
        }
    },
    '~/cartridge/scripts/hooks/payment/processor/processorHelper': {
        createPreferredAddressObj: address => address,
        updateShippingAddress,
        getBillingAddressFromStringValue: billingAddress => billingAddress,
        isSessionPayPalAccountUsed: () => isSessionAccount
    },
    '~/cartridge/scripts/braintree/helpers/paymentHelper': {
        getAmountPaid: () => { 
            return { value: paidAmount }
        },
        isSavedPaypalMethod
    }
});

describe('paypal_form_processor file', () => {
    
    before(() => {
        stub(dw.order.BasketMgr, 'getCurrentBasket');
        dw.order.BasketMgr.getCurrentBasket.returns({});
    });
    after(() => {
        dw.order.BasketMgr.getCurrentBasket.restore();
    });

    describe('getPreferredShippingAddress', () => {
        const getPreferredShippingAddress = paypal_form_processor.__get__('getPreferredShippingAddress');
        let req = { 
            httpParameterMap: {
                braintreePaypalShippingAddress: { stringValue: '2057 Massachusetts Avenue, Fairfax, Washington DC, United States' }
            }
        };

        describe('If customer.authenticated === false', () => {
            before(() => {
                customer.authenticated = false;
            });
            it('response type should be equal -> string', () => {
                expect(getPreferredShippingAddress(req)).to.be.a('string');
            });
            it('response should be equal -> string', () => {
                expect(getPreferredShippingAddress(req)).equal('2057 Massachusetts Avenue, Fairfax, Washington DC, United States');
            });
        });

        describe('If customer.authenticated === true and customerPreferredAddress.getPreferredAddress() !== null', () => {
            before(() => {
                customer = {
                    authenticated: true,
                    getProfile: () => ({
                        getAddressBook: () => {
                            return {
                                preferedAddress: '4618 Beech Street, Lowndesboro, Alabama, United States',
                                getPreferredAddress: function() {
                                    return this.preferedAddress
                                }
                            }
                        }
                    })
                }
            });
            it('response type should be equal -> string', () => {
                expect(getPreferredShippingAddress(req)).to.be.a('string');
            });
            it('response should be equal -> string', () => {
                expect(getPreferredShippingAddress(req)).equal('4618 Beech Street, Lowndesboro, Alabama, United States');
            });
        });

        describe('If customer.authenticated === true and customerPreferredAddress.getPreferredAddress() === null', () => {
            before(() => {
                customer = {
                    authenticated: true,
                    getProfile: () => ({
                        getAddressBook: () => {
                            return {
                                preferedAddress: '',
                                getPreferredAddress: function() {
                                    return this.preferedAddress
                                }
                            }
                        }
                    })
                }
            });
            it('response type should be equal -> string', () => {
                expect(getPreferredShippingAddress(req)).to.be.a('string');
            });
            it('response should be equal -> string', () => {
                expect(getPreferredShippingAddress(req)).equal('2057 Massachusetts Avenue, Fairfax, Washington DC, United States');
            });
        });
    });

    describe('processForm', () => {
        let req = {
            httpParameterMap: {
                accountUUID: {
                    stringValue: null
                },
                braintreeSrcNonce: {
                    stringValue: null
                }
            },
            session: {
                privacyCache: {
                    set: (key, value) => {
                        return { [key]: value }
                    } 
                }   
            }
        };;
        let paymentForm = {
            paymentMethod: {
                value: 'BRAINTREE_PAYPAL'
            }
        };
        let viewFormData = {
            paymentMethod: {
                value: null
            }
        };
        before(() => {
            paypal_form_processor.__set__('updateBillingForm', () => {
                return true;
            });
            paypal_form_processor.__set__('updateShippingAddress', () => {
                return true;
            });
        });
        after(() => {
            paypal_form_processor.__ResetDependency__('updateBillingForm', () => {
                return undefined;
            });
            paypal_form_processor.__ResetDependency__('updateShippingAddress', () => {
                return undefined;
            });
        });

        describe('If currentBasketAmount !== 0', () => {
            before(() => {
                paidAmount.returns(10000);
            });
            after(() => {
                paidAmount.reset();
            });
            it('response type should be equal object', () => {
                expect(paypal_form_processor.processForm(req, paymentForm, viewFormData)).to.be.a('object');
            });
            it('response should consist property error', () => {
                expect(paypal_form_processor.processForm(req, paymentForm, viewFormData)).has.property('error');
            });
            it('response should consist property viewData', () => {
                expect(paypal_form_processor.processForm(req, paymentForm, viewFormData)).has.property('viewData');
            });
            it('response property error type should be equal boolean', () => {
                expect(paypal_form_processor.processForm(req, paymentForm, viewFormData).error).to.be.a('boolean');
            });
            it('response property viewData type should be equal object', () => {
                expect(paypal_form_processor.processForm(req, paymentForm, viewFormData).viewData).to.be.a('object');
            });
            it('response property error should be equal false', () => {
                expect(paypal_form_processor.processForm(req, paymentForm, viewFormData).error).equal(false);
            });
        });

        describe('If currentBasketAmount === 0', () => {
            before(() => {
                paidAmount.returns(0);
            });
            after(() => {
                paidAmount.reset();
            });
            it('response type should be equal object', () => {
                expect(paypal_form_processor.processForm(req, paymentForm, viewFormData)).to.be.a('object');
            });
            it('response should consist property error', () => {
                expect(paypal_form_processor.processForm(req, paymentForm, viewFormData)).has.property('error');
            });
            it('response should consist property viewData', () => {
                expect(paypal_form_processor.processForm(req, paymentForm, viewFormData)).has.property('viewData');
            });
            it('response property error type should be equal boolean', () => {
                expect(paypal_form_processor.processForm(req, paymentForm, viewFormData).error).to.be.a('boolean');
            });
        });
    });
});