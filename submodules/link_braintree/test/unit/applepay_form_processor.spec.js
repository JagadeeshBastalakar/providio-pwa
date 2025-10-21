var { expect } = require('chai');
var { applepay_form_processorPath } = require('./path');
var { stub } = require('sinon');
const proxyquire = require('proxyquire').noCallThru();
require('dw-api-mock/demandware-globals');
require('babel-register')({
    plugins: ['babel-plugin-rewire']
});

let paymentForm = {
    paymentMethod: {
        value: 'BRAINTREE_APPLEPAY'
    }
};

let req = {
    querystring: {
        fromCart: true
    },
    httpParameterMap: {
        braintreeApplePayShippingAddress: { stringValue: '2057 Massachusetts Avenue, Fairfax, Washington DC, United States'},
        braintreeApplePayNonce: { stringValue: 'fsfssw 23wwe3 2Dsw23 wew221'}
    },
    session: {
        privacyCache: {
            set: (key, value) => {
                return { [key]: value }
            } 
        }   
    }
};

const applepay_form_processor = proxyquire(applepay_form_processorPath,{
    '~/cartridge/scripts/hooks/payment/processor/processorHelper': {
        updateShippingAddress: () => true,
        updateBillingForm: () => true,
        getBillingAddressFromStringValue: address => address
    }
});

describe('applepay_form_processor file', () => {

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
        });
        after(() => {
            dw.order.BasketMgr.getCurrentBasket.restore();
        });

        it('response type should be equal object', () => {
            expect(applepay_form_processor.processForm(req, paymentForm, viewFormData)).to.be.a('object');
        });
        it('response should consist property error', () => {
            expect(applepay_form_processor.processForm(req, paymentForm, viewFormData)).has.property('error');
        });
        it('response property error type should be equal boolean', () => {
            expect(applepay_form_processor.processForm(req, paymentForm, viewFormData).error).to.be.a('boolean');
        });
        it('response property error should be equal false', () => {
            expect(applepay_form_processor.processForm(req, paymentForm, viewFormData).error).equal(false);
        });
        it('response should consist property viewData', () => {
            expect(applepay_form_processor.processForm(req, paymentForm, viewFormData)).has.property('viewData');
        });
        it('response property viewData type should be equal boolean', () => {
            expect(applepay_form_processor.processForm(req, paymentForm, viewFormData).viewData).to.be.a('object');
        });
        it('response property viewData object should consist property paymentMethod', () => {
            expect(applepay_form_processor.processForm(req, paymentForm, viewFormData).viewData).has.property('paymentMethod');
        });
        it('response property viewData.email object should be deep equal -> { value: "BRAINTREE_APPLEPAY" }', () => {
            expect(applepay_form_processor.processForm(req, paymentForm, viewFormData).viewData.paymentMethod).deep.equal({ value: 'BRAINTREE_APPLEPAY' });
        });    
    });        
});