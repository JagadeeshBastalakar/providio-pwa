var { expect } = require('chai');
var { postAuthorizationHandlingPath } = require('./path');
require('dw-api-mock/demandware-globals');

const postAuthorizationHandling = require('proxyquire').noCallThru()(postAuthorizationHandlingPath, {});

describe('postAuthorizationHandling file', () => {
    let result = {
        error: false
    };
    let order = {};
    let options = {};
    let session = {
        privacy: { braintreeErrorMsg: null}
    };

    describe('If result.error !== true', () => {
        it('response type should be equal -> object', () => {
            expect(postAuthorizationHandling.postAuthorization(result, order, options)).to.be.a('object');
        });
    });

    describe('If result.error === true and session.privacy.braintreeErrorMsg === Error message', () => {
        before(() => {
            result.error = true;
            session.privacy.braintreeErrorMsg = 'Error message';
        });
        it('response type should be equal -> object', () => {
            expect(postAuthorizationHandling.postAuthorization(result, order, options)).to.be.a('object');
        });
    });
});
