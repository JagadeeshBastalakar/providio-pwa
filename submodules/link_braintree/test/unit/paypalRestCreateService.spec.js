var { expect } = require('chai');
var { paypalRestCreateServicePath } = require('./path');
var { stub } = require('sinon');
const proxyquire = require('proxyquire').noCallThru();
require('dw-api-mock/demandware-globals');

const LocalServiceRegistry = {
    createService: (serviceName, serviceConfig) => {
        return {
            serviceName: serviceName,
            serviceConfig: serviceConfig
        }
    }
};

const paypalRestCreateService = proxyquire(paypalRestCreateServicePath, {
    'dw/svc': {
        LocalServiceRegistry
    },
    'dw/system/Transaction': {}
});

describe('paypalRestCreateService file', () => {
    describe('paypalRestCreateService export', () => {
        it('response type should be equal -> object', () => {
            expect(paypalRestCreateService()).to.be.a('object');
        });
        it('response object should consist property -> createRequest', () => {
            expect(paypalRestCreateService().serviceConfig).has.property('createRequest');
        });
        it('response property createRequest type should be equal -> function', () => {
            expect(paypalRestCreateService().serviceConfig.createRequest).to.be.a('function');
        });
        it('response object should consist property -> parseResponse', () => {
            expect(paypalRestCreateService().serviceConfig).has.property('parseResponse');
        });
        it('response property parseResponse type should be equal -> function', () => {
            expect(paypalRestCreateService().serviceConfig.parseResponse).to.be.a('function');
        });
        it('response object should consist property -> getRequestLogMessage', () => {
            expect(paypalRestCreateService().serviceConfig).has.property('getRequestLogMessage');
        });
        it('response property getRequestLogMessage type should be equal -> function', () => {
            expect(paypalRestCreateService().serviceConfig.getRequestLogMessage).to.be.a('function');
        });
        it('response object should consist property -> getResponseLogMessage', () => {
            expect(paypalRestCreateService().serviceConfig).has.property('getResponseLogMessage');
        });
        it('response property getResponseLogMessage type should be equal -> function', () => {
            expect(paypalRestCreateService().serviceConfig.getResponseLogMessage).to.be.a('function');
        });
    });
});