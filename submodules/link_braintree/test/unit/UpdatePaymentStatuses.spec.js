var { expect } = require('chai');
var { UpdatePaymentStatusesPath } = require('./path');
const proxyquire = require('proxyquire').noCallThru();
var { stub } = require('sinon');
require('dw-api-mock/demandware-globals');
require('babel-register')({
    plugins: ['babel-plugin-rewire']
});

const UpdatePaymentStatuses = proxyquire(UpdatePaymentStatusesPath, {
    'dw/system': dw.system,
    'dw/order': dw.order,
    'dw/system/Status': dw.system.Status,
    'dw/system/Transaction': dw.system.Transaction,
    'dw/order/Order': dw.order.Order,
    'dw/object/SystemObjectMgr': dw.object.SystemObjectMgr,
    '~/cartridge/scripts/braintree/braintreeAPI/braintreeBusinessLogic': {
        searchTransactionsByIds: (orders) => {
            return orders;
        }
    },
    '~/cartridge/scripts/braintree/helpers/paymentHelper': {
        getBraintreePaymentInstrument: order => ({
            getPaymentTransaction: () => ({
                getTransactionID: () => order.transactionID
            })
        })
    }
});

let orders = [{node: { legacyId : 'order_0', status: 'ok'}}, {node: { legacyId : 'order_1', status: 'ok'}}, {node: { legacyId : 'order_2', status: 'ok'}}];

describe('UpdatePaymentStatuses', () => {
    describe('updateOrders', () => {
        const updateOrders = UpdatePaymentStatuses.__get__('updateOrders');
        it('response type sould be undefined', () => {
            expect(updateOrders(orders)).to.be.a('undefined');
        })
    });
});

