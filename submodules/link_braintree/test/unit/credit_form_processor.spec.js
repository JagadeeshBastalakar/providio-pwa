var { expect } = require('chai');
var { credit_form_processorPath } = require('./path');
var { stub } = require('sinon');
const proxyquire = require('proxyquire').noCallThru();
require('dw-api-mock/demandware-globals');
require('babel-register')({
    plugins: ['babel-plugin-rewire']
});

let paymentForm = {
    paymentMethod: {
        value: 'CREDIT_CARD'
    },
    contactInfoFields: {
        email: { value: 'johnSmith_secondary@gmail.com' }
    }
};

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
};

const credit_form_processor = proxyquire(credit_form_processorPath,{
    '~/cartridge/scripts/util/braintreeConstants': {
        SESSION_CARD: 'SESSION_CARD'
    }
});

describe('credit_form_processor file', () => {

    describe('processForm', () => {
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
            credit_form_processor.__set__('getEmail', () => {
                return true;
            });
        });
        after(() => {
            dw.order.BasketMgr.getCurrentBasket.restore();
            credit_form_processor.__ResetDependency__('getEmail', () => {
                return undefined;
            });
        });

        describe('If httpParameterMap.braintreeSrcNonce.stringValue === null and httpParameterMap.accountUUID.stringValue === null', () => {
            it('response type should be equal object', () => {
                expect(credit_form_processor.processForm(req, paymentForm, viewFormData)).to.be.a('object');
            });
            it('response should consist property error', () => {
                expect(credit_form_processor.processForm(req, paymentForm, viewFormData)).has.property('error');
            });
            it('response property error type should be equal boolean', () => {
                expect(credit_form_processor.processForm(req, paymentForm, viewFormData).error).to.be.a('boolean');
            });
            it('response property error should be equal false', () => {
                expect(credit_form_processor.processForm(req, paymentForm, viewFormData).error).equal(false);
            });
            it('response should consist property viewData', () => {
                expect(credit_form_processor.processForm(req, paymentForm, viewFormData)).has.property('viewData');
            });
            it('response property viewData type should be equal boolean', () => {
                expect(credit_form_processor.processForm(req, paymentForm, viewFormData).viewData).to.be.a('object');
            });
            it('response property viewData object should consist property paymentMethod', () => {
                expect(credit_form_processor.processForm(req, paymentForm, viewFormData).viewData).has.property('paymentMethod');
            });
        });
    });        
});