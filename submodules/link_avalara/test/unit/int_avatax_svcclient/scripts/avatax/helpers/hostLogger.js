/* eslint-disable new-cap */
/* eslint-disable eol-last */

'use strict';

// node modules
var chai = require('chai');
var assert = chai.assert;
var chaiSubset = require('chai-subset');
chai.use(chaiSubset);
var proxyquire = require('proxyquire').noCallThru().noPreserveCache();

var hostLogger = proxyquire('../../../../../../cartridges/int_avatax_svcclient/cartridge/scripts/avatax/helpers/hostLogger.js', {
    'dw/system/Logger': require('../../../../../mocks/dw/system/Logger')
});

describe('AvaTax Logger', function () {
    it('should return host logger result', function () {
        var exceptionObject = {};
        exceptionObject.message = 'Error calling AvaTax service';
        var res = hostLogger.log('Error', 'AvaTax.js', 'calculateTax', exceptionObject);
        assert.isNotNull(res);
    });
});