var { expect } = require('chai');
var { xmlHelperPath } = require('./path');
require('dw-api-mock/demandware-globals');

const xmlHelper = require('proxyquire').noCallThru()(xmlHelperPath, {});

describe('xmlHelper', () => {
    it('response type should be object', () => {
        expect(xmlHelper).to.be.a('object');
    });
    it('response should contain property -> parseXml', () => {
        expect(xmlHelper).has.property('parseXml');
    });
    it('response property parseXml type should be -> function', () => {
        expect(xmlHelper.parseXml).to.be.a('function');
    });
});