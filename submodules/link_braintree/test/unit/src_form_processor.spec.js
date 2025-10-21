var { expect } = require('chai');
var { src_form_processorPath } = require('./path');
var { stub } = require('sinon');
require('dw-api-mock/demandware-globals');
require('babel-register')({
    plugins: ['babel-plugin-rewire']
});

let req = {
    httpParameterMap: {
        accountUUID: {
            stringValue: null
        },
        braintreeSrcNonce: {
            stringValue: null
        },
        braintreeSrcShippingAddress: { 
            stringValue: {
                firstName: 'John',
                lastName: 'Smith',
                streetAddress: '3746 Carriage Lane',
                extendedAddress: '3746 Carriage Lane, Mansfield, Ohio, United States',
                locality: 'Mansfield',
                postalCode: '44907',
                countryCode: 'United States',
                region: 'Ohio',
                phoneNumber: '567-443-0310',
                email: 'john_smith@gmail.com' 
            } 
        }
    },
    session: {
        privacyCache: {
            set: (key, value) => {
                return { [key]: value }
            } 
        }   
    },
    querystring: { fromCart: true }
};

let paymentForm = {
    paymentMethod: 'defaultPaymentMethod'
};
let viewFormData = {};

const src_form_processor = require('proxyquire').noCallThru()(src_form_processorPath,{
    '~/cartridge/scripts/hooks/payment/processor/processorHelper': {
        'dw/order/BasketMgr': dw.order.BasketMgr,
        updateShippingAddress: () => true,
        updateBillingForm: () => true,
        getBillingAddressFromStringValue: billingAddress => billingAddress
    }
});

describe('src_form_processor file', () => {
    
    describe('processForm', () => {

        describe('If data.req.httpParameterMap.braintreeSrcBillingAddress.stringValue === null', () => {
            it('response type should be equal -> boolean', () => {
                expect(src_form_processor.processForm(req, paymentForm, viewFormData)).to.be.a('Object');
            });
            it('response should be deep equal -> { error: true }', () => {
                expect(src_form_processor.processForm(req, paymentForm, viewFormData)).deep.equal({ error: true });
            });
        });
        
        describe('If data.req.httpParameterMap.braintreeSrcBillingAddress.stringValue !== null and scrBillingAddress.extendedAddress !== null', () => {
            before(() => {
                req.httpParameterMap.braintreeSrcNonce = { stringValue: 'dde32W BDF32w 32we34 kd34WE' };
                
                stub(dw.order.BasketMgr, 'getCurrentBasket');
                dw.order.BasketMgr.getCurrentBasket.returns({
                    getDefaultShipment: () => 'defaultShipment'
                });
            });
            after(() => {
                dw.order.BasketMgr.getCurrentBasket.restore();
            });

            it('response type should be equal -> Object', () => {
                expect(src_form_processor.processForm(req, paymentForm, viewFormData)).to.be.a('Object');
            });
            it('response should consist property -> error', () => {
                expect(src_form_processor.processForm(req, paymentForm, viewFormData)).has.property('error');
            });
            it('response property error should be equal -> false', () => {
                expect(src_form_processor.processForm(req, paymentForm, viewFormData).error).equal(false);
            });
        });
    });
});