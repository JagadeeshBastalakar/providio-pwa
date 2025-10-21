'use strict';

/**
 * @module taxJarSGJC.js
 *
 * This JavaScript file implements methods (via Common.js exports) that are needed by
 * the new (smaller) CalculateCart.ds script file.  This allows OCAPI calls to reference
 * these tools via the OCAPI 'hook' mechanism
 *
 */

var Logger = require('dw/system/Logger');
var Status = require('dw/system/Status');


/**
 * @function calculate
 *
 * calculate is the arching logic for computing the value of a basket.  It makes
 * calls into cart/calculate.js and enables both SG and OCAPI applications to share
 * the same cart calculation logic.
 *
 * @param {object} basket The basket to be calculated
 */

exports.calculateTax = function (basket) {
    var taxJar = require('*/cartridge/scripts/taxJar');
    if (taxJar.isEnabled()) {
        Logger.getLogger('TaxJar-Tax-Calculation', 'TaxJar').debug('TaxJar Begin Tax Calculation');

        try {
            var result = taxJar.calculateTax(basket);
            if (result) {
                return new Status(Status.OK);
            }
            Logger.getLogger('TaxJar-Tax-Calculation', 'TaxJar').warn('Reverting to default calculation.');
            return false;
        } catch (e) {
            Logger.getLogger('TaxJar-Tax-Calculation', 'TaxJar').error('TaxJar error when calculating tax with message: ' + JSON.stringify(e));
            Logger.getLogger('TaxJar-Tax-Calculation', 'TaxJar').warn('Reverting to default calculation.');
            return false;
        }
    } else {
        Logger.getLogger('TaxJar-Tax-Calculation', 'TaxJar').warn('TaxJar disabled - reverting to default calculation.');
        return false;
    }
};
