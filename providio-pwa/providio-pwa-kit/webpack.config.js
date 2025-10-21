/* eslint-disable @typescript-eslint/no-var-requires */
const config = require('@salesforce/pwa-kit-dev/configs/webpack/config')
var configNames = require('@salesforce/pwa-kit-dev/configs/webpack/config-names')
const Dotenv = require('dotenv-webpack')

config.forEach((c) => {
    c.plugins.push(new Dotenv())
})

config.map((configItem) => {
    if (configItem.name === configNames.CLIENT || configItem.name === configNames.SERVER) {
        configItem.devtool = false
        configItem.module.rules.push({
            test: /\.css$/i,
            use: ['style-loader', 'css-loader']
        })
    }
    return configItem
})

module.exports = config
