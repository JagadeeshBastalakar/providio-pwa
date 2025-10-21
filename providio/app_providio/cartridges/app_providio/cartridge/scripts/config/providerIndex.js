'use strict';

var providerTypes = require('*/cartridge/scripts/config/providerTypeConstants');

var providerIndex = {};

Object.defineProperty(providerIndex, providerTypes.TYPE_IMAGESERVICE, {
    enumerable: true,
    value: require('*/cartridge/scripts/config/provider/imageService')
});

Object.defineProperty(providerIndex, providerTypes.TYPE_EMAIL, {
    enumerable: true,
    value: require('*/cartridge/scripts/config/provider/email')
});

Object.defineProperty(providerIndex, providerTypes.TYPE_TRACKING, {
    enumerable: true,
    value: require('*/cartridge/scripts/config/provider/tracking')
});

Object.defineProperty(providerIndex, providerTypes.TYPE_REVIEWSERVICE, {
    enumerable: true,
    value: require('*/cartridge/scripts/config/provider/reviewService')
});

Object.defineProperty(providerIndex, providerTypes.TYPE_TAXSERVICE, {
    enumerable: true,
    value: require('*/cartridge/scripts/config/provider/taxService')
});

Object.defineProperty(providerIndex, providerTypes.TYPE_PAYMENTSERVICE, {
    enumerable: true,
    value: require('*/cartridge/scripts/config/provider/paymentService')
});

module.exports = providerIndex;

