'use strict';

var Class = require('../util/libInheritance').Class;

var abstractProvider = Class.extend({
    /**
     * Creates a Provider instance
     *
     * @constructs
     *
     * @param {Object} options The options object
     * @param {string} options.type ['emailProvider', 'imageServiceProvider'] The type of the provider to initialize. Required.
     * @param {string} options.provider ['SFCC Imaging Service Provider', ...] The name of the provider. Required.
     */
    init: function (options) {
        var Logger = require('dw/system').Logger;
        /**
        * Name of the provider
        * @type {String}
        */
        this.providerName = options.provider;

        /**
        * Type of the Provider
        * Types are defined here: config/providerTypeConstants
        *
        * @type {String}
        */
        this.providerType = options.type;

        /**
        * Initialize a special custom logger for the framework itself, which can also be used by the implementing providers.
        * However, in most of the cases they have their own logging
        *
        * @type {Logger}
        */
        this.providerLogger = Logger.getLogger('provider-framework', 'provider.' + this.providerType + '.' + this.providerName);
    },

    /**
    * Gets the name of the provider as specified in the initialization options.
    *
    * @return {string} The name of the provider.
    */
    getProviderName: function () {
        return this.providerName;
    },

    /**
    * Gets the type of the provider as specified in the initialization options.
    *
    * @return {string} The type of the provider.
    */
    getProviderType: function () {
        return this.providerType;
    },

    /**
    * The purpose of this method is to render (as part of the page header section) the ISML templates required by the provider.
    * No return value is expected and used.
    */
    renderHeaderTemplate: function () {
        // require('dw/template/ISML').renderTemplate(template);
    },

    /**
    * This method must return an array of strings, containing the URLs for the client-side JS files needed by the provider which
    * should be included as part of the page header section.
    * WARNING - for site rendering performance reasons includes of JS files via this method should ideally be avoided
    *
    * @return {Array} Array of strings with JS file URLs for header include.
    */
    getHeaderScriptUrls: function () {
        return [];
    },

    /**
    * This method must return an array of strings, containing the URLs for all client-side CSS files needed by the provider.
    * The styles will be included in the page header section.
    *
    * @return {Array} Array of strings with CSS file URLs for header include.
    */
    getHeaderStyleUrls: function () {
        return [];
    },

    /**
    * The purpose of this method is to render (as part of the page footer section) the ISML templates required by the provider.
    * No return value is expected and used.
    */
    renderFooterTemplate: function () {
        // require('dw/template/ISML').renderTemplate(template);
    },

    /**
    * This method must return an array of strings, containing the URLs for the client-side JS files needed by the provider which
    * are included in the page footer section.
    * @param {string} pageType pageType for page context sensitive handling
    * @return {array} Array of strings with JS file URLs for footer include.
    */
    getFooterScriptUrls: function (pageType) {
        // eslint-disable-next-line
        var pageType = pageType;
        return [];
    },

    /**
    * This method must return a boolean value indicating if the provider needs deferred loading for its footer/header JS scripts.
    * By default, as implemented here, this method returns true.
    *
    * @return {boolean} True if the provider needs deferred loading, otherwise false.
    */
    deferredLoadingRequired: function () {
        return true;
    },

    /**
    * This method must return an array with cookie names, used by this provider
    *
    * @return {Array} Array of strings with cookies.
    */
    getCookies: function () {
        return [];
    }
});

module.exports = abstractProvider;
