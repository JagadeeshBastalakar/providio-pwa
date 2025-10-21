'use strict';

var RESTResponseMgr = require('dw/system/RESTResponseMgr');

exports.getPopularSuggestions = function () {
    var SuggestModel = require('dw/suggest/SuggestModel');
    var SearchPhraseSuggestions = require('*/cartridge/models/search/suggestions/searchPhrase');

    var httpParams = request.getHttpParameterMap();
    var searchTerms = httpParams.get('c_q').getStringValue();
    var maxSuggestions = httpParams.get('c_limit').getStringValue() || 3;
    var minChars = 3;

    if (searchTerms && searchTerms.length >= minChars) {
        var suggestions = new SuggestModel();
        suggestions.setSearchPhrase(searchTerms);
        suggestions.setMaxSuggestions(maxSuggestions);
        var popularSuggestions = new SearchPhraseSuggestions(suggestions.popularSearchPhrases, maxSuggestions);

        RESTResponseMgr.createSuccess(popularSuggestions).render();
    } else {
        RESTResponseMgr
            .createError(404, 'suggestions-not-found', 'No Suggestion', 'No Suggestions for this search term')
            .render();
    }
};

exports.getPopularSuggestions.public = true;
