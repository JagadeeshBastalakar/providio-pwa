var { expect } = require('chai');
var { customerHelperPath } = require('./path');
var { stub, assert } = require('sinon');
require('dw-api-mock/demandware-globals');


var find = stub();
var updateAddressFields = stub();
let customerId;

const prefs = {
    paymentMethods: {
        BRAINTREE_PAYPAL: {
            paymentMethodId: 'BRAINTREE_PAYPAL'
        },
        BRAINTREE_CREDIT: {
            paymentMethodId: 'BRAINTREE_CREDIT'
        },
        BRAINTREE_APPLEPAY: {
            paymentMethodId: 'BRAINTREE_APPLEPAY'
        },
        BRAINTREE_VENMO: {
            paymentMethodId: 'BRAINTREE_VENMO'
        }
    }
};

const customerHelper = require('proxyquire').noCallThru()(customerHelperPath, {
    'dw/svc': {},
    'dw/system/Transaction': dw.system.Transaction,
    'dw/system': dw.system,
    'dw/order': dw.order,
    'dw/customer': dw.customer,
    '~/cartridge/config/braintreePreferences': prefs,
    '*/cartridge/scripts/util/array': { find },
    '*/cartridge/scripts/helpers/addressHelpers': { updateAddressFields },
    '~/cartridge/scripts/util/braintreeConstants': {},
    '~/cartridge/scripts/braintree/helpers/paymentHelper': {}
});

describe('customerHelper file', () => {
    describe('getCustomerPaymentInstruments', () => {
        const getPaymentInstruments = stub();
        before(() => {
            stub(customer, 'getProfile');
            customer.getProfile.returns({
                getWallet: () => {
                    return {
                        getPaymentInstruments
                    };
                }
            });

            stub(dw.customer.CustomerMgr, 'getProfile');
            dw.customer.CustomerMgr.getProfile.withArgs(prefs.paymentMethods.BRAINTREE_PAYPAL.paymentMethodId).returns({
                getWallet: () => {
                    return {
                        getPaymentInstruments
                    };
                }
            });
        });
        after(() => {
            dw.customer.CustomerMgr.getProfile.restore();
            customer.getProfile.restore();
        });

        describe('Payment method from customers payment methods list customerId == false', () => {
            before(() => {
                customer.authenticated = true;
            });

            it('customer.authenticated == true', () => {
                customerHelper.getCustomerPaymentInstruments(prefs.paymentMethods.BRAINTREE_PAYPAL.paymentMethodId);
                assert.calledWith(getPaymentInstruments, prefs.paymentMethods.BRAINTREE_PAYPAL.paymentMethodId);
            });
        });

        describe('Returns null', () => {
            before(() => {
                customer.authenticated = undefined;
            });

            it('payment instrument == null', () => {
                expect(customerHelper.getDefaultCustomerPaypalPaymentInstrument()).to.be.null;
            });
        });
    });

    describe('getCustomerPaymentInstrument', () => {
        let uuid = '11111';
        let paymentInstrument = {
            UUID: uuid,
            custom: {
                braintreePaypalAccountEmail: '11111'
            }
        };
        let iter = () => {
            return new dw.util.Iterator([paymentInstrument]);
        };
        let getPaymentInstruments = () => ({
            size: stub(),
            iterator: iter
        });

        describe('Return customerId', () => {
            before(() => {
                customerId = true;
            });
            after(() => {
                customerId = null;
            });
            it('customerId == true', () => {
                expect(customerHelper.getCustomerPaymentInstrument()).to.be.getPaymentInstruments;
            });
        });

        describe('Returns false', () => {
            before(() => {
                customer.authenticated = false;
            });
            after(() => {
                customer.authenticated = undefined;
            });

            it('!customer.authenticated', () => {
                uuid = '11111';
                expect(customerHelper.getCustomerPaymentInstrument(uuid)).to.be.false;
            });
        });

        describe('customer payment indstrument', () => {
            let paymentInstruments = null;
            before(() => {
                customer.authenticated = true;
                stub(customer, 'getProfile');
                customer.getProfile.returns({
                    getWallet: () => {
                        return {
                            getPaymentInstruments: () => paymentInstruments
                        };
                    }
                });
            });
            after(() => {
                customer.authenticated = undefined;
                customer.getProfile.restore();
            });

            it('uuid === null', () => {
                uuid = '55555';
                expect(customerHelper.getCustomerPaymentInstrument(uuid)).to.be.false;
            });
            it('customerPaymentInstruments === null', () => {
                uuid = '11111';
                expect(customerHelper.getCustomerPaymentInstrument(uuid)).to.be.false;
            });
            it('customerPaymentInstruments.size() < 1', () => {
                uuid = '11111';
                paymentInstruments = {};
                paymentInstruments.size = () => 0;
                expect(customerHelper.getCustomerPaymentInstrument(uuid)).to.be.false;
            });
        });

        describe('customer payment indstrument', () => {
            before(() => {
                customer.authenticated = true;
                stub(customer, 'getProfile');
                customer.getProfile.returns({
                    getWallet: () => {
                        return {
                            getPaymentInstruments: getPaymentInstruments
                        };
                    }
                });
            });
            after(() => {
                customer.authenticated = undefined;
                customer.getProfile.restore();
            });

            it('return instrument', () => {
                uuid = '11111';
                expect(customerHelper.getCustomerPaymentInstrument(uuid)).to.deep.equal(paymentInstrument);
            });
        });

        describe('return false', () => {
            before(() => {
                customer.authenticated = true;
                stub(customer, 'getProfile');
                customer.getProfile.returns({
                    getWallet: () => {
                        return {
                            getPaymentInstruments: getPaymentInstruments
                        };
                    }
                });
            });
            after(() => {
                customer.authenticated = undefined;
                customer.getProfile.restore();
            });

            it('return instrument', () => {
                uuid = '55555';
                expect(customerHelper.getCustomerPaymentInstrument(uuid)).to.be.false;
            });
        });
    });

    describe('getDefaultCustomerPaypalPaymentInstrument', () => {
        const paymentInstrument = {
            custom: {
                braintreeDefaultCard: true
            }
        };
        const customerId = '11111';
        const instruments = [paymentInstrument];
        instruments.iterator = () => {
            return new dw.util.Iterator([paymentInstrument]);
        };

        describe('Returns the payment instruments', () => {
            it('customerPaymentInstruments != null', () => {
                expect(customerHelper.getDefaultCustomerPaypalPaymentInstrument(customerId)).to.deep.equal(paymentInstrument);
            });
        });

        describe('Returns the payment instruments', () => {
            it('customerPaymentInstruments != null but no braintreeDefaultCard', () => {
                paymentInstrument.custom.braintreeDefaultCard = false;
                expect(customerHelper.getDefaultCustomerPaypalPaymentInstrument(customerId)).to.deep.equal(paymentInstrument);
            });
        });

        describe('Returns null', () => {
            before(() => {
                customerHelper.getCustomerPaymentInstruments.returns(null);
            });
            it('payment instrument == null', () => {
                expect(customerHelper.getDefaultCustomerPaypalPaymentInstrument(customerId)).to.be.null;
            });
        });

        before(() => {
            stub(customerHelper, 'getCustomerPaymentInstruments').returns(
                instruments
            );
        });
        after(() => {
            customerHelper.getCustomerPaymentInstruments.restore();
        });
    });

    describe('getPaypalCustomerPaymentInstrumentByEmail', () => {
        let email = 'a@a.com';
        const braintreePaypalAccountEmail = email;
        const paymentInstrument = {
            custom: {
                braintreePaypalAccountEmail
            }
        };

        const customerPaymentInstruments = {
            iterator: () => {
                return new dw.util.Iterator([paymentInstrument]);
            }
        };

        before(() => {
            stub(customerHelper, 'getCustomerPaymentInstruments').returns(
                customerPaymentInstruments
            );
        });
        after(() => {
            customerHelper.getCustomerPaymentInstruments.restore();
        });

        describe('Returns the payment instruments', () => {
            it('customerPaymentInstruments != null', () => {
                expect(customerHelper.getPaypalCustomerPaymentInstrumentByEmail(email)).to.deep.equal(paymentInstrument);
            });
        });

        describe('Returns null', () => {
            before(() => {
                customerHelper.getCustomerPaymentInstruments.returns(
                    null
                );
            });
            it('customerPaymentInstruments == null', () => {
                expect(customerHelper.getPaypalCustomerPaymentInstrumentByEmail(email)).to.be.null;
            });
        });

        describe('Returns null', () => {
            before(() => {
                email = "other@mail.com";
            });
            it('paymentInst.custom.braintreePaypalAccountEmail !== email', () => {
                expect(customerHelper.getPaypalCustomerPaymentInstrumentByEmail(email)).to.be.null;
            });
        });
    });

    describe('createCustomerId function', () => {
        let siteName = 'SiteGenesis';
        describe('if customer was registered', () => {
            before(() => {
                stub(dw.system.Site, 'getCurrent').returns({
                    getID: () => siteName
                });
            });
            after(() => {
                dw.system.Site.getCurrent.restore();
            });

            afterEach(function () {
                session.privacy.customerId = null;
            });

            const customer = {
                isRegistered: () => true,
                getProfile: () => {
                    return {
                        getCustomerNo: () => '123'
                    };
                }
            };

            describe('If session.privacy.customerId exist', () => {
                before(() => {
                    session.privacy.customerId = 'this_is_customer_id';
                });
                it('should return session.privacy.customerId', () => {
                    expect(customerHelper.createCustomerId(customer)).to.be.equal('this_is_customer_id');
                });
            });

            it('should return site name_customer id', () => {
                expect(customerHelper.createCustomerId(customer)).to.be.equal('sitegenesis_123');
            });

            describe('if site name has more than allowed', () => {
                it('should cut string to allowed length', () => {
                    siteName = 'SiteGenesisWithVeryLongTestStringName';
                    expect(customerHelper.createCustomerId(customer)).to.be.equal('sitegenesiswithverylongtests_123');
                });
            });
        });
    });

    describe('getVenmoCustomerPaymentInstrumentByUserID', () => {
        const userId = '23523gergs';
        const paymentInstrument = {
            custom: {
                braintreeVenmoUserId: userId
            }
        };

        const customerPaymentInstruments = {
            iterator: () => {
                return new dw.util.Iterator([paymentInstrument]);
            }
        };

        before(() => {
            stub(customerHelper, 'getCustomerPaymentInstruments').returns(
                customerPaymentInstruments
            );
        });
        after(() => {
            customerHelper.getCustomerPaymentInstruments.restore();
        });

        describe('If customerPaymentInstruments exists', () => {
            it('should return the payment instrument', () => {
                expect(customerHelper.getVenmoCustomerPaymentInstrumentByUserID(userId)).to.deep.equal(paymentInstrument);
            });
        });

        describe('If there is no customerPaymentInstruments', () => {
            before(() => {
                customerHelper.getCustomerPaymentInstruments.returns(
                    null
                );
            });
            it('should return null', () => {
                expect(customerHelper.getVenmoCustomerPaymentInstrumentByUserID(userId)).to.be.null;
            });
        });
    });

    describe('getPhoneFromProfile', () => {
        let phone = '4084607119';
        const profile = {
            getPhoneMobile: () => phone,
            getPhoneHome: () => phone,
            getPhoneBusiness: () => phone,
        };

        describe('if phone number is provided', () => {
            it('should return phone number', () => {
                expect(customerHelper.getPhoneFromProfile(profile)).to.equal(phone);
            });
            it('should return string', () => {
                expect(customerHelper.getPhoneFromProfile(profile)).to.be.a('string');
            });
        });

        describe('if number not provided at the profile', () => {
            before(() => {
                phone = null;
            });
            it('should return null', () => {
                expect(customerHelper.getPhoneFromProfile(profile)).to.be.null;
            });
        });
    });

    describe('getSavedPayPalPaymentInstrumentByUUID', () => {
        const customerPaymentInstruments = 'paymentMethodFromCart';
        const httpParameterMap = {
            paymentMethodUUID: {
                stringValue: 'paymentMethodFromCart'
            },
            paymentMethodFromBillingPage: {
                stringValue: 'paymentMethodFromBillingPage'
            }
        };

        describe('Returns paymentMethodFromCart', () => {
            before(() => {
                customer.authenticated = true;
                stub(customerHelper, 'getSavedPayPalPaymentInstrumentByUUID').returns(
                    customerPaymentInstruments
                );
            });
            after(() => {
                customerHelper.getSavedPayPalPaymentInstrumentByUUID.restore();
            });
            it('customer.authenticated == true', () => {
                expect(customerHelper.getSavedPayPalPaymentInstrumentByUUID(httpParameterMap)).to.be.customerPaymentInstruments;
            });
        });

        describe('Returns false', () => {
            before(() => {
                customer.authenticated = undefined;
            });

            it('customer.authenticated == undefined', () => {
                expect(customerHelper.getSavedPayPalPaymentInstrumentByUUID(httpParameterMap)).to.be.false;
            });
        });
    });

    describe('clearDefaultProperty', () => {
        
        let pi = {
            custom: {
                    braintreeDefaultCard: 'defaultCard'
            }
        };

        let applicableCCPI = [ pi ];

        describe('if applicable Credit Card Payment Instruments was not provided', () => {
            before(() => {
                applicableCCPI = [];
            }); 
            it('should return object type', () => {
                expect(customerHelper.clearDefaultProperty(applicableCCPI)).to.be.a('object');
            });
            it('should return empty object', () => {
                expect(customerHelper.clearDefaultProperty()).to.deep.equal({});
            });
        });

        describe('if applicable Credit Card Payment Instruments was empty', () => {
             before(() => {
                applicableCCPI = null;
            });
            it('should return object type', () => {
                expect(customerHelper.clearDefaultProperty(applicableCCPI)).to.be.a('object');
            });
            it('should return empty object', () => {
                expect(customerHelper.clearDefaultProperty()).to.deep.equal({});
            });
        });

        describe('if applicable Credit Card Payment Instruments was not empty', () => {
            before(() => {
                applicableCCPI = [ pi ];              
            });
           it('should return object type', () => {
               expect(customerHelper.clearDefaultProperty(applicableCCPI)).to.be.a('object');
           });
           it('should return empty object', () => {
               expect(customerHelper.clearDefaultProperty()).to.deep.equal({});
           });
       });
    });

    describe('setBraintreeDefaultCard', () => {
        let paymentMethodToken = "122332dss332323ww";
        const result = {braintreeDefaultCard: true};
        before(() => {
            stub(customerHelper, 'setBraintreeDefaultCard');
            customerHelper.setBraintreeDefaultCard.withArgs(paymentMethodToken).returns(result);
        });
        after(() => {
            customerHelper.setBraintreeDefaultCard.restore();
        });
        
        describe('If paymentMethodToken is correct', () => {
            it('the value in braintreeDefaultCard should be equal to result', () => {
                expect(customerHelper.setBraintreeDefaultCard("122332dss332323ww")).equal(result);
            });
            it('the type of braintreeDefaultCard should be object', () => {
                expect(customerHelper.setBraintreeDefaultCard("122332dss332323ww")).to.be.a('object');
            });
        });

        describe('If paymentMethodToken is incorrect', () => {
            it('the value in braintreeDefaultCard should not be equal to result', () => {
                expect(customerHelper.setBraintreeDefaultCard("Some other string TOKEN")).is.not.equal(result);
            });
            it('the type of braintreeDefaultCard should not be object', () => {
                expect(customerHelper.setBraintreeDefaultCard("Some other string TOKEN")).to.not.be.a('object');
            });
        });
    });

    describe('createPreferredAddress', () => {
        const payerInfo = {
            firstName: 'John',
            lastName: 'Smith',
            phoneNumber: "5555551234"
        };

        const shippingDataString = JSON.stringify({
            line1: 'Some first address',
            line2: 'Some second address',
            countryCode: 12456,
            state: 321
        });

        before(() => {
            stub(customer, 'getProfile');
            customer.getProfile.returns({
                getAddressBook: () => {
                    return {
                        addressArray: [],
                        setPreferredAddress: function(address) {
                            this.addressArray.push(address)
                        },
                        createAddress: function(address) {
                            return address
                        }
                    };
                }
            });
        });

        after(() => {
            customer.getProfile.restore();
        });
        
        describe('If arguments are correct', () => {
            it('no object should be returned from the function', () => {
                expect(customerHelper.createPreferredAddress(payerInfo, shippingDataString)).to.not.be.a('object');
            });
            it('response type should be undefined', () => {
                expect(customerHelper.createPreferredAddress(payerInfo, shippingDataString)).to.be.a('undefined');
            });
        });

    });

    describe('getCustomerId', () => {
        let user = {
            profile: {
                custom: {
                    braintreeCustomerId: null
                }
            }
        };

        before(() => {
            stub(customerHelper, 'createCustomerId');
            customerHelper.createCustomerId.returns('Some new customer Id');
        });

        after(() => {
            customerHelper.createCustomerId.restore();
        });

        describe('If customer.profile.custom.braintreeCustomerId does not exist', () => {
            it('response should be Some new customer Id', () => {
                expect(customerHelper.getCustomerId(user)).equal('Some new customer Id');
            });
            it('response type should be string', () => {
                expect(customerHelper.getCustomerId(user)).to.be.a('string');
            });
        });

        describe('If customer.profile.custom.braintreeCustomerId exist', () => {
            before(() => {
                user.profile.custom.braintreeCustomerId = 'Some customer id from customer.profile';
            });
            it('response should be Some customer id from customer.profile', () => {
                expect(customerHelper.getCustomerId(user)).equal('Some customer id from customer.profile');
            });
            it('response type should be string', () => {
                expect(customerHelper.getCustomerId(user)).to.be.a('string');
            });
        });
    });

});