'use strict';

var _super = module.superModule;

var gtmHelpers = require('*/cartridge/scripts/gtm/gtmHelpers');

/**
 * Returns custom values of type object
 * @param {Object} customObj : Non primitive data type object.
 * @returns {Object} custom values
 */
function getCustomValues(customObj) {
    var enumValue = require('dw/value/EnumValue');
    var MarkupText = require('dw/content/MarkupText');
    var MediaFile = require('dw/content/MediaFile');
    if (customObj instanceof enumValue || customObj instanceof MarkupText) {
        return customObj.toString();
    } else if (customObj instanceof MediaFile) {
        return customObj.absURL.toString();
    } else if (Object.keys(customObj).length > 0) {
        var arr = [];
        Object.keys(customObj).forEach(function (key) {
            // eslint-disable-next-line no-prototype-builtins
            if (typeof customObj[key] !== 'function' && customObj.hasOwnProperty(key)) {
                arr.push(customObj[key].toString());
            }
        });
        return arr;
    }

    return customObj.toString();
}

/**
 * Returns all custom properties in JSON format
 * @param {Object} obj - Object
 * @returns {JSON} JSON of all the custom properties of respective object
 */
function getAllCustomProps(obj) {
    var customPropsJSON = {};
    if (obj) {
        Object.keys(obj.custom).forEach(function (key) {
            if (this.custom[key] && typeof this.custom[key] !== 'function') {
                if (typeof this.custom[key] === 'object') {
                    customPropsJSON[key] = getCustomValues(this.custom[key]);
                } else if (typeof this.custom[key] === 'boolean') {
                    customPropsJSON[key] = this.custom[key];
                } else {
                    customPropsJSON[key] = this.custom[key].toString();
                }
            }
        }, obj);
    }

    return customPropsJSON;
}

module.exports = function (object, apiProduct, type) {
    _super.call(this, object, apiProduct, type);

    // add master product ID
    if (type === 'variant') {
        var masterProduct = dw.catalog.ProductMgr.getProduct(object.id);
        Object.defineProperty(object, 'masterProductId', {
            enumerable: true,
            value: masterProduct.masterProduct.ID
        });
    }

    // add product custom properties
    Object.defineProperty(object, 'customProps', {
        enumerable: true,
        value: getAllCustomProps(apiProduct)
    });

    Object.defineProperty(object, 'gtmData', {
        enumerable: true,
        value: gtmHelpers.getProductObject(apiProduct)
    });

    Object.defineProperty(object, 'gtmGA4Data', {
        enumerable: true,
        value: gtmHelpers.getGA4ProductObject(apiProduct),
        writable: true
    });
};
