/* eslint-disable new-cap */
/* eslint-disable eol-last */

'use strict';

// node modules
var chai = require('chai');
var assert = chai.assert;
var chaiSubset = require('chai-subset');
chai.use(chaiSubset);
var proxyquire = require('proxyquire').noCallThru().noPreserveCache();

var ctm = proxyquire('../../../../cartridges/int_avatax_svcclient/cartridge/models/voidTransactionModel.js', {});

describe('Void transaction model', function () {
    it('should return an void Transaction object', function () {
        var model = new ctm.VoidTransactionModel();
        assert.notEqual(model, null);
    });
});