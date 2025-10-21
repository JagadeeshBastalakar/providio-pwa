var { expect } = require('chai');
var { googlepay_form_processorPath } = require('./path');
var { stub } = require('sinon');
const proxyquire = require('proxyquire').noCallThru();
require('dw-api-mock/demandware-globals');
require('babel-register')({
    plugins: ['babel-plugin-rewire']
});

let data = { 
    req: { 
        httpParameterMap: {
            braintreeGooglePayBillingAddress: { stringValue: null }
        }
    },
    viewData: {
        address: null,
        phone: null,
        email: null
    },
    paymentForm: {
        contactInfoFields: {
            email: {
                value: 'john_smith@gmail.com'
            }
        }
    }
};

let req = {
    httpParameterMap: {
        accountUUID: {
            stringValue: null
        },
        braintreeGooglePayNonce: {
            stringValue: null
        },
        querystring: {
            fromCart: true
        },
        braintreeGooglePayShippingAddress: { stringValue: '2057 Massachusetts Avenue, Fairfax, Washington DC, United States'}
    },
    session: {
        privacyCache: {
            set: (key, value) => {
                return { [key]: value }
            } 
        }   
    }
};

const googlepay_form_processor = proxyquire(googlepay_form_processorPath,{
    '~/cartridge/scripts/hooks/payment/processor/processorHelper': {
        'dw/order/BasketMgr': dw.order.BasketMgr,
        updateShippingAddress: () => true,
        getBillingAddressFromStringValue: billingAddress => billingAddress
    }
});

describe('googlepay_form_processor file', () => {

    describe('processForm', () => {
        let paymentForm = {
            paymentMethod: {
                value: 'BRAINTREE_GOOGLE_PAY'
            },
            contactInfoFields: {
                email: { value: 'johnSmith@gmail.com' }
            }
        };
        let viewFormData = {
            paymentMethod: {
                value: null
            }
        };
        before(() => {
            stub(dw.order.BasketMgr, 'getCurrentBasket');
            dw.order.BasketMgr.getCurrentBasket.returns({
                getDefaultShipment: () => 'defaultShipment'
            });
            googlepay_form_processor.__set__('updateBillingForm', () => {
                return true;
            });
        });
        after(() => {
            dw.order.BasketMgr.getCurrentBasket.restore();
            googlepay_form_processor.__ResetDependency__('updateBillingForm', () => {
                return undefined;
            });
        });

        describe('If httpParameterMap.braintreeGooglePayNonce.stringValue === null and httpParameterMap.accountUUID.stringValue === null', () => {
            it('response type should be equal object', () => {
                expect(googlepay_form_processor.processForm(req, paymentForm, viewFormData)).to.be.a('object');
            });
            it('response should consist property error', () => {
                expect(googlepay_form_processor.processForm(req, paymentForm, viewFormData)).has.property('error');
            });
            it('response property error type should be equal boolean', () => {
                expect(googlepay_form_processor.processForm(req, paymentForm, viewFormData).error).to.be.a('boolean');
            });
            it('response property error should be equal false', () => {
                expect(googlepay_form_processor.processForm(req, paymentForm, viewFormData).error).equal(false);
            });
        });

        describe('If httpParameterMap.braintreeGooglePayNonce.stringValue !== null and httpParameterMap.accountUUID.stringValue !== null', () => {
            before(() => {
                req.httpParameterMap.accountUUID.stringValue = 'DDas2-sdsd-ds34-332w';
                req.httpParameterMap.braintreeGooglePayNonce.stringValue = 'dd887s-sdu876-ds87s8-sddf9S';
            });
            it('response type should be equal object', () => {
                expect(googlepay_form_processor.processForm(req, paymentForm, viewFormData)).to.be.a('object');
            });
            it('response should consist property error', () => {
                expect(googlepay_form_processor.processForm(req, paymentForm, viewFormData)).has.property('error');
            });
            it('response should consist property viewData', () => {
                expect(googlepay_form_processor.processForm(req, paymentForm, viewFormData)).has.property('viewData');
            });
            it('response property error type should be equal boolean', () => {
                expect(googlepay_form_processor.processForm(req, paymentForm, viewFormData).error).to.be.a('boolean');
            });
            it('response property viewData type should be equal object', () => {
                expect(googlepay_form_processor.processForm(req, paymentForm, viewFormData).viewData).to.be.a('object');
            });
            it('response property error should be equal false', () => {
                expect(googlepay_form_processor.processForm(req, paymentForm, viewFormData).error).equal(false);
            });
        });
    });
});