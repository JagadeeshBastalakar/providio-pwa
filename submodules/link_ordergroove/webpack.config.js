'use strict';

var path = require('path');
var jsFiles = require('sgmf-scripts').createJsPath();

module.exports = [{
    mode: 'production',
    name: 'js',
    entry: jsFiles,
    output: {
        path: path.resolve('./cartridges/int_ordergroove/cartridge/static'),
        filename: '[name].js'
    }
}];
