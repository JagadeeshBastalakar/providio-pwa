var { expect } = require('chai');
var { btTransactionMgrPath } = require('./path');
const proxyquire = require('proxyquire').noCallThru();
require('dw-api-mock/demandware-globals');
require('babel-register')({
    plugins: ['babel-plugin-rewire']
});

const btTransactionMgr = proxyquire(btTransactionMgrPath, {
    'dw/value/Money': dw.value.Money,
    '*/cartridge/scripts/braintree/bmBraintreeHelper': {
        getLogger: {},
        getBraintreePaymentInstrument: {}
    },
    '*/cartridge/scripts/util/braintreeConstants': {
        TYPE_TRANSACTION: 'TRANSACTION'
    },
    '*/cartridge/models/btGraphQLSdk': () => {
        return {
            searchTransactionById: obj => obj,
            searchRefundTransactionById: obj => obj
        }
    }
});

describe('btTransactionMgr file', () => {

    describe('defineTransactionType', () => {
        const defineTransactionType = btTransactionMgr.__get__('defineTransactionType');
        let transactionType;

        describe('If transactionType is empty', () => {
            before(() => {
                transactionType = null;
            });
            it('response type should be equal -> string', () => {
                expect(defineTransactionType(transactionType)).to.be.a('string');
            });
            it('response should be equal -> TRANSACTION', () => {
                expect(defineTransactionType(transactionType)).equal('TRANSACTION');
            });
        });

        describe('If transactionType isnot empty', () => {
            before(() => {
                transactionType = 'payment';
            });
            it('response type should be equal -> string', () => {
                expect(defineTransactionType(transactionType)).to.be.a('string');
            });
            it('response should be equal -> TRANSACTION', () => {
                expect(defineTransactionType(transactionType)).equal('PAYMENT');
            });
        });
    });

    describe('findTransactionById', () => {
        const findTransactionById = btTransactionMgr.__get__('findTransactionById');
        let id = '2155874';
        it('response type should be equal -> object', () => {
            expect(findTransactionById(id)).to.be.a('object');
        });
        it('response object should be deep equal -> { transactionId: "2155874" }', () => {
            expect(findTransactionById(id)).deep.equal({ transactionId: '2155874' });
        });
    });

    describe('findRefundTransactionById', () => {
        const findRefundTransactionById = btTransactionMgr.__get__('findRefundTransactionById');
        let id = '2155874';
        it('response type should be equal -> object', () => {
            expect(findRefundTransactionById(id)).to.be.a('object');
        });
        it('response object should be deep equal -> { transactionId: "2155874" }', () => {
            expect(findRefundTransactionById(id)).deep.equal({ transactionId: '2155874' });
        });
    });

    describe('getFullOrderTransactionIdsList', () => {
        const getFullOrderTransactionIdsList = btTransactionMgr.__get__('getFullOrderTransactionIdsList');
        let order = { 
            custom: { partialTransactions: '' }
        };
        let initialOrderTransactionId = '122143';

        describe('If partialTransactionsIds.length === 0', () => {
            it('response type should be equal -> array', () => {
                expect(getFullOrderTransactionIdsList(order, initialOrderTransactionId)).to.be.a('array');
            });
            it('response type should be equal -> array', () => {
                expect(getFullOrderTransactionIdsList(order, initialOrderTransactionId)).deep.equal(['122143']);
            });
        });

        describe('If partialTransactionsIds.length > 0', () => {
            before(() => {
                order.custom = { partialTransactions: '122144,122145,122146' };
            });
            it('response type should be equal -> array', () => {
                expect(getFullOrderTransactionIdsList(order, initialOrderTransactionId)).to.be.a('array');
            });
            it('response type should be equal -> array', () => {
                expect(getFullOrderTransactionIdsList(order, initialOrderTransactionId)).deep.equal(['122143','122144','122145','122146']);
            });
        });
    });
});