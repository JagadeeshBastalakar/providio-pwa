/* eslint-disable new-cap */
/* eslint-disable eol-last */

'use strict';

// node modules
var chai = require('chai');
var assert = chai.assert;
var chaiSubset = require('chai-subset');
chai.use(chaiSubset);
var proxyquire = require('proxyquire').noCallThru().noPreserveCache();


// Mock service data models
var createTransactionModelMock = require("../../../../../helpers/taxcalculationHelper");
var addressValidationInfoMock = require("../../../../../helpers/addressvalidatioHelper")
    .addressValidationModelMock;
var commitTransactionModelMock = require("../../../../../helpers/committransactionHelper");
var voidTransactionModelMock = require("../../../../../helpers/voidtransactionHelper");
var invalidTaxResponseMock = require("../../../../../helpers/taxcalculationHelper")
    .taxationResponseInvalidAddress;

// Mock service responses
var createTransactionResponseMock = require("../../../../../helpers/taxcalculationHelper")
    .taxationresponseMock;
var addressValidationResponseMock = require("../../../../../helpers/addressvalidatioHelper")
    .addressValidationResponseMock;
var commmitTransactionResponseMock = require("../../../../../helpers/committransactionHelper")
    .commitTransactionResponseMock;
var voidTransactionResponseMock = require("../../../../../helpers/voidtransactionHelper")
    .voidTransactionResponseMock;

var getURL = function () {
    return 'sandbox';
};

var str = "";

var LocalServiceRegistry = {
    createService: function (serviceName, config) {
        return {
            getConfiguration: function () {
                return {
                    getCredential: function () {
                        return {
                            getURL: getURL,
                            getUser: function () {},
                            getPassword: function () {}
                        };
                    }
                };
            },
            addHeader: function (key, val) {},
            setURL: function (url) {},
            setRequestMethod: function (method) {},
            call: function () {
                return {
                    status: 'OK',
                    object: JSON.stringify({
                        value: ['@nextLink', 'b', 'c'],
                        status: 'OK'
                    })
                };
            }
        };
    }
};

global.dw = {
    util: {
        StringUtils: require('../../../../../mocks/dw/util/stringUtils')
    }
};

global.session = {
    privacy: {
        sitesource: ''
    }
};

global.settingsObject = {
    taxationpolicy: 'net'
};

global.empty = function (variable) {
    var isEmpty = true;
    if (variable) {
        isEmpty = false;
    }
    return isEmpty;
};


var calculateTaxHelper = {
    verifyBevAlcEnabled: function () {
        return {};
    },
};

// AvaTax service client mock
var avaTaxClient = {
    voidTransaction: function (
        companyCode,
        transactionCode,
        voidTransactionModel
    ) {
        if (str == 'pass') {
            return voidTransactionResponseMock;
        } else if (str == 'error') {
            return {
                statusCode: 'ERROR',
                error: 'error',
                message: 'error message'
            };
        } else if (str == 'errorMessage') {
            return {
                statusCode: 'ERROR',
                errorMessage: 'error message'
            };
        }
    },
    commitTransaction: function (
        companyCode,
        transactionCode,
        commitTransactionModel,
        documentType
    ) {
        if (str == 'pass') {
            return commmitTransactionResponseMock;
        } else if (str == 'error') {
            return {
                statusCode: 'ERROR',
                error: 'error',
                message: 'error message'
            };
        } else if (str == 'errorMessage') {
            return {
                statusCode: 'ERROR',
                errorMessage: 'error message'
            };
        }
    },
    resolveAddressPost: function (addressValidationInfo) {
        return addressValidationResponseMock;
    },
    createTransaction: function (createTransactionModel, include) {
        if (str == 'pass') {
            return createTransactionResponseMock;
        } else if (str == 'error') {
            return {
                statusCode: 'ERROR',
                error: 'error',
                message: 'error message'
            };
        } else if (str == 'errorMessage') {
            return {
                statusCode: 'ERROR',
                errorMessage: 'error message'
            };
        }
    },
    getAuthInfo: function () {
        return {};
    },
    leLog: function (jsonLog) {
        if (str = 'pass') {
            return {
                success: null
            };
        } else {
            return {
                success: false
            };
        }
    }
};


//line Level Address JSON
var lineLevelAddress = {
};

//avaBevAlcConf JSON
var avaBevAlcConf = {
};

var avaTax = {
};

var avLogger = {
    avConfigDebugLogs: function () {
        return {};
    },
    avPerformanceLogs: function () {
        return {};
    }
};

var bevAlcShipmentHelper = proxyquire('../../../../../../cartridges/int_avatax_sfra/cartridge/scripts/helpers/avatax/bevAlcShipmentHelper.js', {
    'dw/svc/LocalServiceRegistry': LocalServiceRegistry,
    'dw/system/Logger': require('../../../../../mocks/dw/system/Logger'),
    'dw/util/StringUtils': require('../../../../../mocks/dw/util/stringUtils'),
    'dw/util/SortedMap': require('../../../../../mocks/dw/util/SortedMap'),
    'dw/system': require('../../../../../mocks/dw/system'),
    'dw/system/Status': require('../../../../../mocks/dw/system/Status'),
    'dw/order': require('../../../../../mocks/dw/order'),
    'dw/order/OrderMgr': require('../../../../../mocks/dw/order/OrderMgr'),
    'dw/web/Resource': require('../../../../../mocks/dw/web/Resource'),
    'dw/util': require('../../../../../mocks/dw/util'),
    'dw/value': require('../../../../../mocks/dw/value'),
    'dw/system/Site': require('../../../../../mocks/dw/system/Site'),
    'dw/util/Decimal': require('../../../../../mocks/dw/util/Decimal'),
    '*/cartridge/scripts/helpers/avatax/calculateTaxHelper': calculateTaxHelper,
    '*/cartridge/scripts/avaTaxClient': avaTaxClient,
    '*/avLogger': avLogger,
    '*/cartridge/models/addressValidationInfo': addressValidationInfoMock,
    '*/cartridge/models/commitTransactionModel': commitTransactionModelMock,
    '*/cartridge/models/createTransactionModel': createTransactionModelMock,
    '*/cartridge/models/voidTransactionModel': voidTransactionModelMock,
    '*/cartridge/scripts/lineLevelAddress.json': lineLevelAddress,
    '*/cartridge/scripts/avaBevAlcConf.json': avaBevAlcConf,
    '*/cartridge/scripts/avaTax': avaTax
});

describe('BevAlc Shipment Helper', function () {
    it('should return error result when empty values sent to register shipment', function () {
        var res = bevAlcShipmentHelper.registerOrOverrideShipment({}, {}, {});
        assert.notEqual(res.status, 'OK');
    });

    it('should get override order result', function () {
        var res = bevAlcShipmentHelper.registerOrOverrideShipment(null, 'testorder', true);
        assert.isNotNull(res);
    });

    it('should return register order result', function () {
        var res = bevAlcShipmentHelper.registerOrOverrideShipment(null, 'testorder', false);
        assert.isNotNull(res);
    });

    it('should return error result for cancel bevalc order when empty value passed', function () {
        var res = bevAlcShipmentHelper.cancelOrder({}, {});
        assert.notEqual(res.status, 'OK');
    });

    it('should return cancel bevalc order result', function () {
        var res = bevAlcShipmentHelper.cancelOrder('testorder', false);
        assert.isNotNull(res);
    });
});