'use strict';

var Site = require('dw/system/Site');

var providerConfig = {
	
	/**
	 * method to fetch the needed provider for the current site
	 * This might link to a site preference
	 */
    getEnabledProvider: function () {
        return Site.getCurrent().getCustomPreferenceValue('reviewsProvider');
    },
    
    /**
     * define the configType of the provider 
     * "single" Just one implementing provider can be configured on the provider interface.
     * "multi" Multiple implementing provider can be configured on the provider interface and each of them have to be invoked.
     * "event" Provides a way to handle a more dynamic/advanced type of interface, where multiple provider are connected to one interface.
     * 
     */
    configType: 'single',
    
    /**
     * typically just pointer to the abstract type provider
     */
    default: 'reviewServiceProvider'
};

module.exports = providerConfig;
