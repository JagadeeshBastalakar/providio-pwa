/* eslint-disable linebreak-style */
'use strict';
var processInclude = require('base/util');
// eslint-disable-next-line no-undef
$(document).ready(function () {
    if (window.resources.preferences.isGiftCertEnabled) {
        processInclude(require('./profile/giftCard.js'));
    }
});

