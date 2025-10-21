'use strict';
var server = require('server');

// Sample empty page to show marketing cloud personalizations.
server.get('Show', function (req, res, next) {

    res.render('recommendations/marketingRecommendations.isml');

    next();
});

module.exports = server.exports();
