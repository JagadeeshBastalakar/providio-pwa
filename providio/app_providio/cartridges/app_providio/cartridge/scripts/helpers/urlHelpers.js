'use strict';

var _super = module.superModule;

/**
 * @description remove the parameter and its value from the given url and returns the changed url
 * @param {string} url the url from which the parameter will be removed
 * @param {string} name the name of parameter that will be removed from url
 * @returns {string} returns the changed url
 */
_super.removeParamFromURL = function (url, name) {
    if (url.indexOf('?') === -1 || url.indexOf(name + '=') === -1) {
        return url;
    }

    var hash;
    var params;
    var domain = url.split('?')[0];
    var paramUrl = url.split('?')[1];
    var newParams = [];

    // if there is a hash at the end, store the hash
    if (paramUrl.indexOf('#') > -1) {
        hash = paramUrl.split('#')[1] || '';
        paramUrl = paramUrl.split('#')[0];
    }

    params = paramUrl.split('&');

    for (var i = 0; i < params.length; i++) {
        // put back param to newParams array if it is not the one to be removed
        if (params[i].split('=')[0] !== name) {
            newParams.push(params[i]);
        }
    }

    return domain + '?' + newParams.join('&') + (hash ? '#' + hash : '');
};

/**
 * @description appends the parameter with the given name and value to the given url and returns the changed url
 * @param {string} url the url to which the parameter will be added
 * @param {string} name the name of the parameter
 * @param {string} value the value of the parameter
 * @returns {string} returns the changed url
 */
_super.appendParamToURL = function (url, name, value) {
    // quit if the param already exists
    if (url.indexOf(name + '=') !== -1) {
        return url;
    }
    var separator = url.indexOf('?') !== -1 ? '&' : '?';

    return url + separator + name + '=' + encodeURIComponent(value);
};

/**
 * @description Extracts all parameters from a given query string into an object
 * @param {string} qs the query string from which the parameters will be extracted
 * @returns {string} returns parameter
 */
_super.getQueryStringParams = function (qs) {
    if (!qs || qs.length === 0) {
        return {};
    }
    var params = {};
    var unescapedQS = decodeURIComponent(qs);
    // Use the String::replace method to iterate over each
    // name-value pair in the string.
    unescapedQS.replace(new RegExp('([^?=&]+)(=([^&]*))?', 'g'),
        function ($0, $1, $2, $3) {
            params[$1] = $3;
        }
    );

    return params;
};

/**
 * @description Gets parameter by name
 * @param {string} name parameter name
 * @param {string} url the url from which parameter will be returned
 * @returns {string} parameter
 */
_super.getParameterByName = function (name, url) {
    if (!url) {
        return '';
    }
    name = name.replace(/[\[\]]/g, '\\$&'); // eslint-disable-line no-useless-escape
    var regex = new RegExp('[?&]' + name + '(=([^&#]*)|&|#|$)');
    var results = regex.exec(url);
    if (!results) return null;
    if (!results[2]) return '';

    return decodeURIComponent(results[2].replace(/\+/g, ' '));
};

/**
 * @description Replaces url param
 * @param {string} url the url
 * @param {string} paramName parameter name
 * @param {string} paramValue parameter value
 * @returns {string} replace url
 */
_super.replaceUrlParam = function (url, paramName, paramValue) {
    if (paramValue == null) {
        paramValue = '';
    }
    var pattern = new RegExp('\\b(' + paramName + '=).*?(&|$)');
    if (url.search(pattern) >= 0) {
        return url.replace(pattern, '$1' + paramValue + '$2');
    }

    return url + (url.indexOf('?') > 0 ? '&' : '?') + paramName + '=' + paramValue;
};

module.exports = _super;
