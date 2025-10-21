var { expect } = require('chai');
var { venmo_form_processorPath } = require('./path');
const proxyquire = require('proxyquire').noCallThru();
var { stub } = require('sinon');
require('dw-api-mock/demandware-globals');

const venmo_form_processor = proxyquire(venmo_form_processorPath, {});

describe('processForm', () => {
    let req = {
        session: {
            privacyCache: {
                set: (key, value) => {
                    return {
                        [key]: value
                    }
                }
            }
        } 
    };
    let paymentForm = {
        paymentMethod: {
            value: 'BRAINTREE_VENMO',
            htmlName: 'BRAINTREE_VENMO_FIELD'
        },
        contactInfoFields: {
            email: {
                value: 'johnDow@gmail.com'
            }
        }
    };
    let viewFormData = {
        paymentMethod: {
            value: null,
            htmlName: null
        }
    };

    const result = { 
        paymentMethod: { 
            value: 'BRAINTREE_VENMO',
            htmlName: 'BRAINTREE_VENMO_FIELD'
        }
    };

    it('response type shoud be object', () => {
        expect(venmo_form_processor.processForm(req, paymentForm, viewFormData)).to.be.a('object');
    });
    it('response shoud have property error', () => {
        expect(venmo_form_processor.processForm(req, paymentForm, viewFormData)).has.property('error');
    });
    it('response property error type should be boolean', () => {
        expect(venmo_form_processor.processForm(req, paymentForm, viewFormData).error).to.be.a('boolean');
    });
    it('response property error should be equal -> false', () => {
        expect(venmo_form_processor.processForm(req, paymentForm, viewFormData).error).equal(false);
    });
    it('response property viewData type should be object', () => {
        expect(venmo_form_processor.processForm(req, paymentForm, viewFormData).viewData).to.be.a('object');
    });
    it('response property viewData should be deep equal -> result', () => {
        expect(venmo_form_processor.processForm(req, paymentForm, viewFormData).viewData).deep.equal(result);
    });
});