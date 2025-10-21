'use strict';

var cookieHelper = {
    /*
     * Function that can be used to create cookies
     */
    createCookie: function (name, value, path, maxAge, domain) {
        var Cookie = require('dw/web/Cookie');
        var newCookie = new Cookie(name, value);
        newCookie.setPath(path);
        if (domain) {
            newCookie.setDomain(domain);
        }
        if (maxAge) {
            newCookie.setMaxAge(maxAge);
        }
        response.addHttpCookie(newCookie);
        return newCookie;
    },

    /*
     * Function that can be used to get cookie
     */
    getCookie: function (name) {
        var cookie = request.httpCookies[name];
        if (cookie != null) {
            return cookie;
        }
        return null;
    },

    /*
     * Function that can be used to get cookie
     */
    deleteCookie: function (name) {
        var cookie = request.httpCookies[name];
        if (cookie != null) {
            cookie.setMaxAge(0);
            cookie.value = null;
            cookie.setPath('/');
            response.addHttpCookie(cookie);
        }
    },

    /*
     * Function to update value of cookies
     */
    updateCookie: function (name, value) {
        var cookie = request.httpCookies[name];
        if (cookie != null) {
            cookie.setValue(value);
            cookie.setPath('/');
            response.addHttpCookie(cookie);
        }
    },

    /*
     * Function to check if GDPR cookie on storing cookies was allowed/rejected
     */
    isGDPRCookieAvailable: function () {
        var gdprCookie = this.getCookie('gdpr_consent_cookie');
        return gdprCookie ? true : false;
    },

    /*
     * Function to set cookie for customer data
     */
    setCustomerCookie: function (data) {
        if (!customer.authenticated || !customer.registered) {
            return;
        }

        // add customer data
        data.customerData = {
            registered: customer.registered,
            authenticated: customer.authenticated,
            profile: {
                firstName: customer.profile.firstName
            }
        };

        // encode data which will stores in cookie
        var StringUtils = require('dw/util/StringUtils');
        var compressedData = StringUtils.encodeBase64(JSON.stringify(data));

        // create or update _cpi cookie (customer profile information)
        var cpiCookie = this.getCookie('_cpi');
        if (cpiCookie == null) {
            this.createCookie('_cpi', compressedData, '/');
        } else {
            this.updateCookie('_cpi', compressedData, '/');
        }

        return;
    },

    /*
     * Function to get cookie for customer data
     */
    getCustomerCookie: function () {
        var cpiCookie = this.getCookie('_cpi');
        if (cpiCookie != null && cpiCookie.value != null) {
            var StringUtils = require('dw/util/StringUtils');
            return JSON.parse(StringUtils.decodeBase64(cpiCookie.value));
        }
        return null;
    },

    /*
     * Function to delete customer data cookie
     */
    deleteCustomerCookie: function () {
        this.deleteCookie('_cpi');
    }
};

module.exports = cookieHelper;