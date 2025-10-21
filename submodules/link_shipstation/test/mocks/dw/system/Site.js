/**
* Represents the current site
*/

var Site = function(){};

var customPref = {
    'ShipStationEnabled': true,
    'ShipStationUser': 'test',
    'ShipStationPass': 'test'
}

Site.setCustomPref = function(key, value){
    customPref[key] = value;
}

Site.prototype.getCurrencyCode = function(){};
Site.prototype.getName = function(){};
Site.prototype.getID = function(){};
Site.getCurrent = function(){return new Site()};
Site.prototype.getPreferences = function(){
    return {
        custom: customPref
    }
};
Site.prototype.getHttpHostName = function(){};
Site.prototype.getHttpsHostName = function(){};

Site.prototype.getCustomPreferenceValue = function(strKey){
    return customPref[strKey];
};
Site.prototype.setCustomPreferenceValue = function(strKey, value){
    customPref[strKey] = value;
};
Site.prototype.getDefaultLocale = function(){};
Site.prototype.getAllowedLocales = function(){};
Site.prototype.getAllowedCurrencies = function(){};
Site.prototype.getDefaultCurrency = function(){};
Site.prototype.getTimezone = function(){};
Site.prototype.getTimezoneOffset = function(){};
//Site.getCalendar = function(){return new require('../util/Calendar')();};
Site.prototype.isOMSEnabled = function(){};
Site.prototype.currencyCode=null;
Site.prototype.name=null;
Site.prototype.ID=null;
Site.prototype.current=null;
Site.prototype.preferences=null;
Site.prototype.httpHostName=null;
Site.prototype.httpsHostName=null;
Site.prototype.customPreferenceValue=null;
Site.prototype.defaultLocale=null;
Site.prototype.allowedLocales=null;
Site.prototype.allowedCurrencies=null;
Site.prototype.defaultCurrency=null;
Site.prototype.timezone=null;
Site.prototype.timezoneOffset=null;
Site.prototype.calendar=null;

module.exports = Site;