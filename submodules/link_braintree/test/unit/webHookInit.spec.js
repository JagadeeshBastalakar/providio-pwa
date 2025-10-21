var { expect } = require('chai');
var { webHookInitPath } = require('./path');
const proxyquire = require('proxyquire').noCallThru();
var { stub } = require('sinon');
require('dw-api-mock/demandware-globals');
require('babel-register')({
    plugins: ['babel-plugin-rewire']
});

const webHookInit = proxyquire(webHookInitPath, {
    'dw/web/Resource': dw.web.Resource,
    'dw/crypto/Encoding': dw.crypto.Encoding,
    'dw/crypto/WeakMessageDigest': dw.crypto.WeakMessageDigest,
    'dw/crypto/WeakMac': dw.crypto.WeakMac,
    '~/cartridge/scripts/braintree/helpers/xmlHelper': {
        parseXml: xmlPayload => xmlPayload
    },
    '~/cartridge/scripts/braintree/helpers/paymentMethodWhHelper': {
        getBtServiceCredentials: () => 'BRAINTREE_CREDENTIALS',
        signatureWithPayloadComparizon: (signature, value) => {
            return {
                signature: signature,
                sha1HexDigestValue: value
            }
        },
        getSha1HexDigestValue: (password, data) => {
            return {
                password: password,
                data: data
            }
        }
    }
});

describe('webHookInit file', () => {
    describe('webHookInitF function', () => {
        const webHookInitFunction = webHookInit.__get__('webHookInit');
        let webHookInitModel = {
            credentials: null  
        };
        it('current webHookInitModel type should be equal to object', () => {
            webHookInitFunction.call(webHookInitModel);
            expect(webHookInitModel).to.be.a('object');
        });
        it('current webHookInitModel should has property credentials', () => {
            webHookInitFunction.call(webHookInitModel);
            expect(webHookInitModel).has.property('credentials');
        });
        it('current webHookInitModel property credentials type should be equal string', () => {
            webHookInitFunction.call(webHookInitModel);
            expect(webHookInitModel.credentials).to.be.a('string');
        });
        it('current function should change value of property credentials from null to BRAINTREE_CREDENTIALS', () => {
            webHookInitFunction.call(webHookInitModel);
            expect(webHookInitModel.credentials).equal('BRAINTREE_CREDENTIALS');
        });
    });

    describe('matchingSignature function', () => {
        const matchingSignature = webHookInit.__get__('matchingSignature');
        let credentialsObj = {
            credentials: {
                user: 'John Smith'
            }  
        };
        let signaturePairs = [];
        describe('If credentials.user === publicKey', () => {
            before(() => {
                signaturePairs = [
                    ['John Smith', 'joHnSmitHSignature'],
                    ['John Jons', 'joHnJonsSignature']
                ];
            });
            it('response type shold be a string', () => {
                expect(matchingSignature.call(credentialsObj, signaturePairs)).to.be.a('string');
            });
            it('response shold be equal -> joHnSmitHSignature', () => {
                expect(matchingSignature.call(credentialsObj, signaturePairs)).equal('joHnSmitHSignature');
            });
        });
        describe('If credentials.user !== publicKey', () => {
            before(() => {
                signaturePairs = [
                    ['John Smit', 'joHnSmitHSignature'],
                    ['John Jons', 'joHnJonsSignature']
                ];
            });
            it('response shold be equal -> null', () => {
                expect(matchingSignature.call(credentialsObj, signaturePairs)).equal(null);
            });
        });
    });
    
    describe('parsePayload', () => {
        let payload = true;
        before(() => {
            stub(dw.web.Resource, 'msg');
            dw.web.Resource.msg.withArgs('braintree.paymentMethod.webhook.payload.not.exist', 'locale', 'null').returns('payload parameter is required');
            dw.web.Resource.msg.withArgs('braintree.paymentMethod.webhook.payload.contains.illegal.characters', 'locale', 'null').returns('payload contains illegal characters');
            stub(dw.crypto.Encoding,'fromBase64');
            dw.crypto.Encoding.fromBase64.withArgs(payload).returns('optimal_payload');
        });
        after(() => {
            dw.web.Resource.msg.restore();
            dw.crypto.Encoding.fromBase64.restore();
        });
        describe('If argument payload exist',() => {
            it('response type should be string', () => {
                expect(webHookInit.prototype.parsePayload(payload)).to.be.a('string');
            });
            it('response should be equal -> ', () => {
                expect(webHookInit.prototype.parsePayload(payload)).equal('optimal_payload');
            });
        }); 
    }); 

    describe('validateSignature', () => {
        let payload = true;
        let signatureString = 'JohnSmith|joHnSmitHSignature&JohnJons|joHnJonsSignature';
        let signature = 'joHnSmitHSignature';
        let self = {
            credentials: {
                password: 'JohnSmithPassword'
            }
        };
        before(() => {
            webHookInit.__set__('matchingSignature', () => {
                return signature;
            });
        });
        after(() => {
            webHookInit.__ResetDependency__('matchingSignature', () => {
                return undefined;
            });
        });
        describe('If !signatureString === false exist and !signature === false', () => {
            it('response type should be equal to boolean', () => {
                expect(webHookInit.prototype.validateSignature.call(self,signatureString, payload)).to.be.a('boolean');
            });
            it('response should be equal true', () => {
                expect(webHookInit.prototype.validateSignature.call(self,signatureString, payload)).equal(true);
            });
        });
    });
}); 