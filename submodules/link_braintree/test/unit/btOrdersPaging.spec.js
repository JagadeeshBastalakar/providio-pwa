var { expect } = require('chai');
var { btOrdersPagingPath } = require('./path');
const proxyquire = require('proxyquire').noCallThru();
require('dw-api-mock/demandware-globals');
require('babel-register')({
    plugins: ['babel-plugin-rewire']
});

const btOrdersPaging = proxyquire(btOrdersPagingPath,{
    'dw/web/PagingModel': () => {
        return {}
    }
});

const obj = {
    pagingModel: 'default'
};

describe('btOrdersPaging file', () => {
    describe('OrdersPagingModel', () => {
        const OrdersPagingModel = btOrdersPaging.__get__('OrdersPagingModel');
        it('obj property OrdersPagingModel should be equal to -> null', () => {
            OrdersPagingModel.call(obj);
            expect(obj.pagingModel).equal(null);
        });
    });
});



