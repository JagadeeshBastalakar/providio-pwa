'use strict';

var ATTRIBUTE_NAME = 'color';
var collections = require('*/cartridge/scripts/util/collections');
var URLUtils = require('dw/web/URLUtils');

module.exports = function (object, hit) {
    Object.defineProperty(object, 'variantImages', {
        enumerable: true,
        value: (function () {
            if(!hit) {
                return;
            }
            var colors = hit.getRepresentedVariationValues(ATTRIBUTE_NAME);

            return [{
                values: collections.map(colors, function (color) {
                    var apiImage = color.getImage('large', 0);
                    if (!apiImage) {
                        return {};
                    }
                    return {
                        displayValue: color.displayValue,
                        images: {
                            large: [{
                                alt: apiImage.alt,
                                url: apiImage.URL.toString(),
                                title: apiImage.title
                            }]
                        },
                    };
                })
            }];
        }())
    });
};
