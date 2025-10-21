'use strict';

var baseCart = require('base/cart/cart');
var baseProduct = require('../product/base');

baseCart.selectAttribute = baseProduct.selectAttribute;
baseCart.colorAttribute = baseProduct.colorAttribute;
baseCart.pdpImagesSlick = baseProduct.pdpImagesSlick;
baseCart.quickViewImagesSlick = baseProduct.quickViewImagesSlick;

$('body').on('editproductmodal:ready', function () {
    baseProduct.quickViewImagesSlick();
});

module.exports = baseCart;
