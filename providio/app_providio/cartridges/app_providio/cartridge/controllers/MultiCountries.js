var server = require('server');

var cache = require('*/cartridge/scripts/middleware/cache');

/**
 * MultiCountries-Load : To load the multicountries object for windows.Countries for the pages where address form is available.
 * Its invoked from app.template.afterFooter.
 * @name MultiCountries-Load
 * @function
 * @memberof MultiCountries
 * @param {middleware} - cache.applyDefaultCache
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.get(
    'Load',
    cache.applyDefaultCache,
    function (req, res, next) {
        var countryHelpers = require('*/cartridge/scripts/helpers/countriesHelpers');
        res.render('components/header/multiCountries', { countryData: JSON.stringify(countryHelpers.getCountriesAndRegions()), countryCodeData: JSON.stringify(countryHelpers.getCountriesCodesCO()) });
        next();
    }
);

module.exports = server.exports();
