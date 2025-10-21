'use strict';

/**
 * central Providers Manager module
 *
 * usage : require('plugin_provider_manager');
 *
 */

// API Imports
var Logger = require('dw/system').Logger.getLogger('provider-framework', 'provider.manager');
var Site = require('dw/system').Site;

var providerIndex = require('*/cartridge/scripts/config/providerIndex');

/**
 * utility function to actually require the correct script based on naming convention
 *
 * @param {string} providerName - name of the provider script to search for
 * @param {boolean} defaultFallback - flag to mark the fallback, as the lookpath will be different
 * @return {Object} Provider
 */
var loadProvider = function (providerName, defaultFallback) {
    var path = defaultFallback ? '*/cartridge/scripts/provider/' : '*/cartridge/scripts/provider/modules/';
    if (!empty(providerName) && typeof providerName === 'string' && providerName.length) {
        try {
            var ProviderClass = require(path + providerName);
            var providerInstance = new ProviderClass();
            return providerInstance;
        } catch (e) {
            if (defaultFallback) {
                // the fallback should always be successful, hence we log an error
                Logger.error(e.message);
            } else { Logger.warn(e.message); }
        }
    }
    return null;
};

module.exports = {

    /**
    * The list of required providers
    * @constant
    * @type {Array} array of provider objects
    */
    REQUIRED_PROVIDER_LIST: [],

    PROVIDER_TYPES: require('*/cartridge/scripts/config/providerTypeConstants'),

    /**
     *
     * validate the provider execution against the provider configuration before anything is loaded
     *
     * @param {string} providerType provider type
     * @param {string} callType call type - single, multi, event
     * @param {string} event optional: the event to be triggered for event based providers
     *
     * @returns {Object} validation result
     */
    validateProviderCall: function (providerType, callType, event) {
        if (typeof providerType !== 'string') {
            return {
                success: false,
                errorMsg: 'name must be String'
            };
        }

        if (!this.isProviderSupported(providerType)) {
            return {
                success: false,
                errorMsg: 'provider ' + providerType + ' not supported'
            };
        }

        var providerConfig = providerIndex[providerType];

        if (callType !== providerConfig.configType) {
            return {
                success: false,
                errorMsg: 'type mismatch for provider ' + providerType + '. Storefront was expecting -' + callType + '- but provider is -' + providerConfig.configType + '-'
            };
        }

        if (providerConfig.configType === 'event' && (typeof event !== 'string')) {
            return {
                success: false,
                errorMsg: 'event based provider ' + providerType + ' but event missing'
            };
        }

        return {
            success: true,
            errorMsg: ''
        };
    },

    /**
     *
     * check if the provider type is supported based on the provider index
     *
     * @param {string} providerType provider type
     *
     * @returns {boolean} provider supported
     *
     */
    isProviderSupported: function (providerType) {
        var supportedProviderIds = Object.keys(providerIndex).map(function (key) {
            return key;
        });
        return supportedProviderIds.indexOf(providerType) !== -1;
    },

    /**
     *
     * handle a single select provider
     *
     * @param {string} type provider type to be called
     *
     * @returns {Object} provider instance
     *
     */
    handleSingleSelectProvider: function (type) {
        var providerConfig = providerIndex[type];

        var enabledProvider = providerConfig.getEnabledProvider();
        // get the configured provider
        var provider;

        if (enabledProvider !== 'default') {
            provider = loadProvider(enabledProvider);
        }

        // fallback to interface class
        if (empty(provider)) {
            provider = loadProvider(providerConfig.default, true);
        }

        return provider;
    },

    /**
     *
     * handle a multi select provider
     *
     * @param {string} type provider type to be called
     *
     * @returns {Object} provider instance
     *
     */
    handleMultiSelectProvider: function (type) {
        var providerConfig = providerIndex[type];
        var enabledProvider = providerConfig.getEnabledProvider();
        // get the configured provider
        var providers = [];

        for (var i = 0, len = enabledProvider.length; i < len; i += 1) {
            var provider;
            if (enabledProvider[i] !== 'default') {
                provider = loadProvider(enabledProvider[i]);
            }

            if (empty(provider)) {
                provider = loadProvider(providerConfig.default, true);
            }
            providers.push(provider);
        }

        return providers;
    },

    /**
     *
     * handle a event provider
     *
     * @param {string} type provider type to be called
     * @param {string} event event to be triggered
     *
     * @returns {Object} provider instance
     *
     */
    handleEventProvider: function (type, event) {
        var providerConfig = providerIndex[type];
        var enabledProvider = providerConfig.getEnabledProvider(event);
        // get the configured provider

        var provider;

        if (enabledProvider !== 'default') {
            provider = loadProvider(enabledProvider);
        }

        // fallback to interface class
        if (empty(provider)) {
            provider = loadProvider(providerConfig.default, true);
        }

        return provider;
    },

    /**
     * Get the current provider
     *
     * @param {string} providerType provider type
     * @param {string} callType call type - single, multi, event
     * @param {string} event optional: the event to be triggered for event based providers
     *
     * @return {Object} provider instance
     */
    getProvider: function (providerType, callType, event) {
        var provider;
        var result = {
            provider: null,
            success: false,
            errorMsg: ''
        };

        Logger.info('Starting to load provider : ' + providerType + '. Props - "type" ' + callType + ' "event" ' + event);

        var validationResult = this.validateProviderCall(providerType, callType, event);

        if (!validationResult.success) {
            result.errorMsg = validationResult.errorMsg;
            Logger.warn('provider validation failed - errorMsg: ' + result.errorMsg);
            return result;
        }

        if (callType === 'single') {
            provider = this.handleSingleSelectProvider(providerType);
            result.provider = provider;
            result.success = true;

            Logger.info('Provider load successful : ' + provider.getProviderName());
        }

        if (callType === 'multi') {
            var providerArray = this.handleMultiSelectProvider(providerType);
            result.provider = providerArray;
            result.success = true;
        }

        if (callType === 'event') {
            provider = this.handleEventProvider(providerType, event);
            result.provider = provider;
            result.success = true;
        }

        if (!result.success) {
            result.errorMsg = 'Something went wrong for provider : ' + providerType + '. Props - "type" ' + callType + ' "event" ' + event;
            Logger.warn(result.errorMsg);
            return result;
        }

        return result;
    },

    /**
     * Getting the list of the currently activated providers
     * Including a special handling for Tracking and Email
     *
     * @return {array} list of all enabled provider
     */
    getAllProviders: function () {
        // TODO eventually create this utility function
        return [];
    },

    /**
     * Returns a Object containing the Custom Loader JSON Configuration
     *
     * @return {Object} custom loader config
     *
     */
    getCustomLoaderConfig: function () {
        var customLoaderCache = require('dw/system/CacheMgr').getCache('customLoader');
        var customLoader = customLoaderCache.get(Site.current.ID, function loadCustomLoader() {
            return require('*/cartridge/scripts/config/customloader').getConfiguration();
        });
        return customLoader;
    },

    /**
     * Getting the global and page specific provider objects
     *
     * @param {string} pageType get all the provider for a specific type of page
     *
     * @return {array} list with objects of all required providers
     */
    getRequiredProviders: function (pageType) {
        if (this.REQUIRED_PROVIDER_LIST.length > 0) {
            return this.REQUIRED_PROVIDER_LIST;
        }

        var supportedProviderIds = Object.keys(providerIndex).map(function (key) {
            return key;
        });

        var providerIds = [];

        var loaderJson = this.getCustomLoaderConfig();

        if (loaderJson) {
            var customLoaderJson = loaderJson;
            var providerName = null;
            // add any global providers - the are used by all pages
            if ('globalSettings' in customLoaderJson) {
                var globalSettings = customLoaderJson.globalSettings;
                if ('providers' in globalSettings) {
                    var globalProviders = globalSettings.providers;
                    for (var j = 0; j < globalProviders.length; j += 1) {
                        providerName = globalProviders[j];
                        if (supportedProviderIds.indexOf(providerName) !== -1) {
                            providerIds.push(providerName);
                        } else {
                            Logger.error('ProviderMgr.js: ' + providerName + 'is not supported');
                        }
                    }
                }
            }
            // add any page context type-specific providers
            if ('pageContextTypes' in customLoaderJson) {
                var pageContextTypes = customLoaderJson.pageContextTypes;
                // use only the providers explicitly specified in the page configuration
                if (pageType in pageContextTypes && 'providers' in pageContextTypes[pageType]) {
                    var currentPageProviders = pageContextTypes[pageType].providers;
                    for (var k = 0; k < currentPageProviders.length; k += 1) {
                        providerName = currentPageProviders[k];
                        if (supportedProviderIds.indexOf(providerName) !== -1) {
                            if (providerIds.indexOf(providerName) === -1) {
                                providerIds.push(providerName);
                            }
                        } else {
                            Logger.error('ProviderMgr.js: ' + providerName + 'is not supported');
                        }
                    }
                }
            }
        }

        var requiredProvidersList = this.getProvidersList(providerIds);

        this.REQUIRED_PROVIDER_LIST = requiredProvidersList;

        return requiredProvidersList;
    },

    /**
     * Getting the list of providers by given provider ids array
     * Including a special handling for multi select and event provider
     *
     * @param {array} providerIDs list of provider type IDs
     *
     * @return {array} list with objects of all required providers
     */
    getProvidersList: function (providerIDs) {
        var provider;
        var providerList = [];

        for (var k = 0; k < providerIDs.length; k += 1) {
            var providerConfig = providerIndex[providerIDs[k]];

            // this will only work with non event providers, as only those can be fetched based on the provider type id alone
            if (providerConfig.configType !== 'event') {
                var enabledProvider;
                if (providerConfig.configType === 'multi') {
                    enabledProvider = providerConfig.getEnabledProvider();
                } else {
                    enabledProvider = [providerConfig.getEnabledProvider()];
                }
                // get the configured provider

                for (var i = 0; i < enabledProvider.length; i += 1) {
                    if (enabledProvider[i] !== 'default') {
                        provider = loadProvider(enabledProvider[i]);
                    }

                    if (empty(provider)) {
                        provider = loadProvider(providerConfig.default, true);
                    }
                    providerList.push(provider);
                }
            }
        }

        return providerList;
    }

};
