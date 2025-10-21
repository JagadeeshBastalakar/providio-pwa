'use strict';

var base = module.superModule;

/**
 * Validates basket content
 * @param {dw.order.Basket} basket - existing basket
 * @returns {boolean} - return boolean value of content
 */
function validateContent(basket) {
	// type: dw.util.Collection
	var plis = basket.getProductLineItems();
	// type: dw.util.Collection
	var gclis = basket.getGiftCertificateLineItems();

	return (plis.size() === 0 && gclis.size() === 0) ? false : true;
}


module.exports = {
	validateContent: validateContent
};

Object.keys(base).forEach(function (prop) {
    // eslint-disable-next-line no-prototype-builtins
    if (!module.exports.hasOwnProperty(prop)) {
        module.exports[prop] = base[prop];
    }
});
