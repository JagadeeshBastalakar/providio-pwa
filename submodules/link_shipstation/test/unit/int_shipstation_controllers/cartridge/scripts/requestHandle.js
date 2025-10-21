var assert = require('chai').assert;
var Site = require('../../../../mocks/dw/system/Site');
var xmlError = require('../../../../mocks/cartridge/scripts/xmlError');
var ordersExtract = require('../../../../mocks/cartridge/scripts/ordersExtract');
var proxyquire = require('proxyquire').noCallThru().noPreserveCache();
var requestHandle = proxyquire('../../../../../cartridges/int_shipstation_controllers/cartridge/scripts/requestHandle',{
    'dw/system/Site': Site,
    '*/cartridge/scripts/xmlError': xmlError,
    '*/cartridge/scripts/ordersExtract': ordersExtract
})

describe('handleRequest-controllers', function(){

    // helper function for encoding simulation
    var encoded = function(string){return string.split("").reverse().join("")};

    //variables setup
    var login = Site.getCurrent().getCustomPreferenceValue('ShipStationUser');
    var password = Site.getCurrent().getCustomPreferenceValue('ShipStationPass');
    var authorizationValid = 'Basic ' + encoded(login) + ':' + encoded(password);

    global.request = {
        httpParameterMap: {
            action: {
                stringValue: 'export'
            }
        },
        httpHeaders: 
        {
            authorization: authorizationValid
        },
        
    }
    global.dw = {
        util: {
            StringUtils: {
                encodeBase64: function(string){return encoded(string)}
            }
        }
    }
    global.XML = function(){};
    XML.prototype.toXMLString = function(){};
    global.response = {
        setHttpHeader: function(){},
        setStatus: function(){},
        writer: {
            print: function(){}
        }
    }


    //testing
    it('handle should return undefined in case of success', function(){
        assert.isUndefined(requestHandle.handle());
    });

    it('auth should return false if there is no authorization provided', function(){
        global.request.httpHeaders.authorization = undefined;
        assert.isFalse(requestHandle.auth());
        global.request.httpHeaders.authorization = authorizationValid;
    });

    it('auth should return false if authentication is not valid', function(){
        global.request.httpHeaders.authorization = 'wrongValues';
        assert.isFalse(requestHandle.auth());
        global.request.httpHeaders.authorization = authorizationValid;
    });


    it('auth should return true if login and password are encoded and valid', function(){
        var authorization = authorizationValid;
        
        assert.notInclude(authorization, login, 'Login is not encoded');
        assert.notInclude(authorization, password, 'Password is not encoded');
        assert.isTrue(requestHandle.auth(), 'Auth doesn\'t accept valid credentials')
    });

});

