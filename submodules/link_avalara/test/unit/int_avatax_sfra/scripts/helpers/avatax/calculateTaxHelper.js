/* eslint-disable new-cap */
/* eslint-disable eol-last */

'use strict';

// node modules
var chai = require('chai');
var assert = chai.assert;
var chaiSubset = require('chai-subset');
chai.use(chaiSubset);
var proxyquire = require("proxyquire")
    .noCallThru()
    .noPreserveCache();

var ArrayList = require("../../../../../mocks/dw.util.Collection");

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

global.empty = function (variable) {
    var isEmpty = true;
    if (variable) {
        isEmpty = false;
    }
    return isEmpty;
};

global.toString = function (variable) {
    return variable;
};

global.customer = {
    profile: {
        customerNo: '12321'
    },
    authenticated: {

    }
};

global.session = {
    privacy: {
        sitesource: ""
    }
};

global.settingsObject = {
    taxationpolicy:  'net'
};

var LocalServiceRegistry = {
    createService: function (serviceName, config) {
        return {
            getConfiguration: function () {
                return {
                    getCredential: function () {
                        return {
                            getURL: function () {
                                return "sandbox";
                            },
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
                    status: "OK",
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

var str = "";


var prodID = 'product-id';

var mockOptions = [{
    optionId: 'option 1',
    selectedValueId: '123',
    shipment: {
        ID: ''
    },
    proratedPrice: {
        value: 10
    }
},
{
    optionId: 'option 2',
    selectedValueId: '1234',
    shipment: {
        ID: ''
    },
    proratedPrice: {
        value: 9
    }
}
];

var availabilityModelMock = {
inventoryRecord: {
    ATS: {
        value: 3
    }
}
};
var shippingAddressValid = {
addressLines: ['900 winslow way e'],
administrativeArea: '',
city: 'Bainbridge Island',
country: 'United States',
countryCode: 'us',
emailAddress: 'dev@avalara.com',
familyName: 'Doe',
givenName: 'John',
locality: '',
phoneNumber: '3333333333',
stateCode: 'WA',
postalCode: '98110',
subAdministrativeArea: '',
subLocality: ''
};


var productLineItemMock_core = new ArrayList([{
    UUID: '12345',
    productID: '701643465309M',
    getProduct: function () {
        return this;
    },
    proratedPrice: {
        price: 100
    },
    shipment: {
        shippingAddress: {
            addressLines: ['900 winslow way e'],
            administrativeArea: '',
            city: 'Bainbridge Island',
            country: 'United States',
            countryCode: {
                getDisplayValue: function () {
                    return 'us';
                }
            },
            emailAddress: 'dev@avalara.com',
            familyName: 'Doe',
            givenName: 'John',
            locality: '',
            phoneNumber: '3333333333',
            stateCode: 'WA',
            postalCode: '98110',
            subAdministrativeArea: '',
            subLocality: ''
        }
    },
    quantity: {
        value: 1
    },
    taxClassID: 'P0000000',
    setQuantityValue: function () {
        return;
    },
    quantityValue: 1,
    adjustedPrice: 100,
    product: {
        availabilityModel: availabilityModelMock,
        UPC: '',
        shortDescription: {
            source: ''
        }
    },
    optionProductLineItems: new ArrayList(mockOptions),
    bundledProductLineItems: new ArrayList([]),
    shippingLineItem: {
        surcharge: true,
        shipment: {
            ID: 'qw'
        },
        adjustedPrice: {
            value: 2
        }
    },
    productName: function () {
        return 'product name';
    }
},
{
    UUID: '54321',
    productID: '701643465410M',
    getProduct: function () {
        return this;
    },
    proratedPrice: {
        price: 140
    },
    shipment: {
        shippingAddress: {
            addressLines: ['900 winslow way e'],
            administrativeArea: '',
            city: 'Bainbridge Island',
            country: 'United States',
            countryCode: {
                getDisplayValue: function () {
                    return 'us';
                }
            },
            emailAddress: 'dev@avalara.com',
            familyName: 'Doe',
            givenName: 'John',
            locality: '',
            phoneNumber: '3333333333',
            stateCode: 'WA',
            postalCode: '98110',
            subAdministrativeArea: '',
            subLocality: ''
        }
    },
    quantity: {
        value: 1
    },
    setQuantityValue: function () {
        return;
    },
    quantityValue: 1,
    adjustedPrice: 140,
    product: {
        availabilityModel: availabilityModelMock,
        UPC: '',
        shortDescription: {
            source: ''
        }
    },
    optionProductLineItems: new ArrayList(mockOptions),
    bundledProductLineItems: new ArrayList([]),
    shippingLineItem: {
        surcharge: true,
        shipment: {
            ID: 'qw'
        },
        adjustedPrice: {
            value: 2
        }
    },
    productName: function () {
        return 'product name';
    }
},
{
    UUID: '989766',
    productID: 'STANDARD_SHIPPING',
    getProduct: function () {
        return this;
    },
    proratedPrice: {
        price: 15.99
    },
    shipment: {
        shippingAddress: {
            addressLines: ['900 winslow way e'],
            administrativeArea: '',
            city: 'Bainbridge Island',
            country: 'United States',
            countryCode: {
                getDisplayValue: function () {
                    return 'us';
                }
            },
            emailAddress: 'dev@avalara.com',
            familyName: 'Doe',
            givenName: 'John',
            locality: '',
            phoneNumber: '3333333333',
            stateCode: 'WA',
            postalCode: '98110',
            subAdministrativeArea: '',
            subLocality: ''
        }
    },
    quantity: {
        value: 1
    },
    setQuantityValue: function () {
        return;
    },
    quantityValue: 1,
    adjustedPrice: 15.99,
    optionProductLineItems: new ArrayList(mockOptions),
    bundledProductLineItems: new ArrayList([]),
    shippingLineItem: {
        surcharge: true,
        shipment: {
            ID: 'qw'
        },
        adjustedPrice: {
            value: 2
        }
    },
    product: {
        UPC: '',
        shortDescription: {
            source: ''
        }
    },
    productName: function () {
        return 'product name';
    }
}
]);

var productLineItemMock_sli = new ArrayList([{
    UUID: '1232222145',
    productID: '701643465309M',
    getProduct: function () {
        return this;
    },
    proratedPrice: {
        price: 100
    },
    shipment: {
        shippingAddress: {
            addressLines: ['900 winslow way e'],
            administrativeArea: '',
            city: 'Bainbridge Island',
            country: 'United States',
            countryCode: {
                getDisplayValue: function () {
                    return 'us';
                }
            },
            emailAddress: 'dev@avalara.com',
            familyName: 'Doe',
            givenName: 'John',
            locality: '',
            phoneNumber: '3333333333',
            stateCode: 'WA',
            postalCode: '98110',
            subAdministrativeArea: '',
            subLocality: ''
        }
    },
    quantity: {
        value: 1
    },
    taxClassID: 'P0000000',
    setQuantityValue: function () {
        return;
    },
    quantityValue: 1,
    adjustedPrice: 100,
    product: {
        availabilityModel: availabilityModelMock,
        UPC: '',
        shortDescription: {
            source: ''
        }
    },
    optionProductLineItems: new ArrayList(mockOptions),
    bundledProductLineItems: new ArrayList([]),
    shippingLineItem: {
        surcharge: true,
        shipment: {
            ID: 'qw'
        },
        adjustedPrice: {
            value: 2
        }
    },
    productName: function () {
        return 'product name';
    }
},
{
    UUID: '5432222221',
    productID: '701643465410M',
    getProduct: function () {
        return this;
    },
    proratedPrice: {
        price: 140
    },
    shipment: {
        shippingAddress: {
            addressLines: ['900 winslow way e'],
            administrativeArea: '',
            city: 'Bainbridge Island',
            country: 'United States',
            countryCode: {
                getDisplayValue: function () {
                    return 'us';
                }
            },
            emailAddress: 'dev@avalara.com',
            familyName: 'Doe',
            givenName: 'John',
            locality: '',
            phoneNumber: '3333333333',
            stateCode: 'WA',
            postalCode: '98110',
            subAdministrativeArea: '',
            subLocality: ''
        }
    },
    quantity: {
        value: 1
    },
    setQuantityValue: function () {
        return;
    },
    quantityValue: 1,
    adjustedPrice: 140,
    product: {
        availabilityModel: availabilityModelMock,
        UPC: '',
        shortDescription: {
            source: ''
        }
    },
    optionProductLineItems: new ArrayList(mockOptions),
    bundledProductLineItems: new ArrayList([]),
    shippingLineItem: {
        surcharge: true,
        shipment: {
            ID: 'qw'
        },
        adjustedPrice: {
            value: 2
        }
    },
    productName: function () {
        return 'product name';
    }
},
{
    UUID: '9897122266',
    productID: 'STANDARD_SHIPPING',
    getProduct: function () {
        return this;
    },
    proratedPrice: {
        price: 15.99
    },
    shipment: {
        shippingAddress: {
            addressLines: ['900 winslow way e'],
            administrativeArea: '',
            city: 'Bainbridge Island',
            country: 'United States',
            countryCode: {
                getDisplayValue: function () {
                    return 'us';
                }
            },
            emailAddress: 'dev@avalara.com',
            familyName: 'Doe',
            givenName: 'John',
            locality: '',
            phoneNumber: '3333333333',
            stateCode: 'WA',
            postalCode: '98110',
            subAdministrativeArea: '',
            subLocality: ''
        }
    },
    quantity: {
        value: 1
    },
    setQuantityValue: function () {
        return;
    },
    quantityValue: 1,
    adjustedPrice: 15.99,
    optionProductLineItems: new ArrayList(mockOptions),
    bundledProductLineItems: new ArrayList([]),
    shippingLineItem: {
        surcharge: true,
        shipment: {
            ID: 'qw'
        },
        adjustedPrice: {
            value: 2
        }
    },
    product: {
        UPC: '',
        shortDescription: {
            source: ''
        }
    },
    productName: function () {
        return 'product name';
    }
}
]);

var shipments = [{
shippingMethod: {
    ID: '005'
},
shippingAddress: {
    addressLines: ['900 winslow way e'],
    administrativeArea: '',
    city: 'Bainbridge Island',
    country: 'United States',
    countryCode: {
        getDisplayValue: function () {
            return 'us';
        }
    },
    emailAddress: 'dev@avalara.com',
    familyName: 'Doe',
    givenName: 'John',
    locality: '',
    phoneNumber: '3333333333',
    stateCode: 'WA',
    postalCode: '98110',
    subAdministrativeArea: '',
    subLocality: ''
},
shippingLineItems: new ArrayList(productLineItemMock_sli)

}];

var createApiBasket = function () {
var basket = {
    allProductLineItems: productLineItemMock_core,
    defaultShipment: {
        shipments: shipments,
        shippingAddress: shippingAddressValid
    },
    custom: {
        taxDetail: {}
    }
};
basket.getAllProductLineItems = function () {
    return basket.allProductLineItems;
};
basket.productLineItems = basket.allProductLineItems;
// basket.shipments = new ArrayList(shipments);
basket.shipments = new ArrayList();
basket.giftCertificateLineItems = new ArrayList([{
    UUID: '1856fsfs2',
    lineItemText: 'line item text',
    giftCertificateID: '123456325a',
    shipment: shipments[0],
    getPriceValue: function () {
        return 12.00;
    },
    getLineItemText: function () {
        return 'line item text';
    }
}]);
basket.getAllLineItems = function () {
    var allLineItems = productLineItemMock_core;
    productLineItemMock_core.addAll(productLineItemMock_sli);

    return allLineItems;
}
basket.allLineItems = basket.getAllLineItems();
basket.getPriceAdjustments = function () {
    return new ArrayList([new require('../../../../../mocks/dw/order/PriceAdjustment')()]);
}
basket.shippingPriceAdjustments = new ArrayList([new require('../../../../../mocks/dw/order/PriceAdjustment')()]);
return basket;
};

// AvaTax service client mock
var avaTaxClient = {
    getSubscriptions: function (){
        var getSubscriptionsMock = 'AvaAlcohol'
        return getSubscriptionsMock;
    },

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
    "lladdresses":
    {
        "701643465309M":
        {
            "merchantId":"1234",
            "shipfrom":
            {
            "line1": "900 winslow way e",
            "line2":"",
            "line3":"",
            "city":"Bainbridge Island",
            "region":"WA",
            "postalCode":"98110",
            "countryCode":"US"
            }
        }
    }
};

//avaBevAlcConf JSON
var avaBevAlcConf = {
};

//avaMerchantConf JSON
var avaMerchantConf = {
};

//avaTax 
var avaTax = {
};

var calculateTaxHelper = proxyquire('../../../../../../cartridges/int_avatax_sfra/cartridge/scripts/helpers/avatax/calculateTaxHelper.js', {
    'dw/svc/LocalServiceRegistry': LocalServiceRegistry,
    'dw/system/Logger': require('../../../../../mocks/dw/system/Logger'),
    'dw/util/StringUtils': require('../../../../../mocks/dw/util/stringUtils'),
    'dw/util/SortedMap': require('../../../../../mocks/dw/util/SortedMap'),
    "dw/system": require("../../../../../mocks/dw/system"),
    "dw/system/Status": require("../../../../../mocks/dw/system/Status"),
    "dw/order": require("../../../../../mocks/dw/order"),
    'dw/order/OrderMgr':require("../../../../../mocks/dw/order/OrderMgr"),
    'dw/web/Resource':require("../../../../../mocks/dw/web/Resource"),
    "dw/util": require("../../../../../mocks/dw/util"),
    "dw/value": require("../../../../../mocks/dw/value"),
    "dw/system/Logger": require("../../../../../mocks/dw/system/Logger"),
    "dw/system/Site": require("../../../../../mocks/dw/system/Site"),
    'dw/util/SortedMap': require('../../../../../mocks/dw/util/SortedMap'),
    'dw/util/Decimal': require('../../../../../mocks/dw/util/Decimal'),
    "*/cartridge/scripts/avaTaxClient": avaTaxClient,
    "*/cartridge/models/addressValidationInfo": addressValidationInfoMock,
    "*/cartridge/models/commitTransactionModel": commitTransactionModelMock,
    "*/cartridge/models/createTransactionModel": createTransactionModelMock,
    "*/cartridge/models/voidTransactionModel": voidTransactionModelMock,
    "*/cartridge/scripts/lineLevelAddress.json":lineLevelAddress,
    "*/cartridge/scripts/avaMerchantConf.json":avaMerchantConf,
    "*/cartridge/scripts/avaBevAlcConf.json":avaBevAlcConf,
    '*/cartridge/scripts/avaTax': avaTax
});


describe('Tax calculation helper', function () {

    it('should return BevAlc Transaction Attributes of product', function () {
        var res = calculateTaxHelper.getBevAlcTransactionAttributes(prodID);
        assert.isNotNull(res);
    });
});