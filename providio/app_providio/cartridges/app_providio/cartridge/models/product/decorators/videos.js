'use strict';

var collections = require('*/cartridge/scripts/util/collections');

/**
 * @constructor
 * @classdesc Returns videos for a given product
 * @param {dw.catalog.Product} product - product to return images for
 * @param {Object} config - configuration object with image types
 */
function getVideos(product, config) {
    var images = product.getImages('videos');
    var result = {};

    if (config.quantity === 'single') {
        var firstImage = collections.first(images);
        if (firstImage) {
            result = [{
                alt: firstImage.alt,
                url: firstImage.URL.toString().substring(firstImage.URL.toString().indexOf('https'), firstImage.URL.toString().length),
                title: firstImage.title,
                video: true
            }];
        }
    } else {
        result = collections.map(images, function (image, index) {
            return {
                alt: image.alt,
                url: image.URL.toString().substring(image.URL.toString().indexOf('https'), image.URL.toString().length),
                title: image.title,
                index: index.toString(),
                video: true
            };
        });
    }

    return result;
}

module.exports = function (object, product, config) {
    Object.defineProperty(object, 'videos', {
        enumerable: true,
        value: getVideos(product, config)
    });
};
