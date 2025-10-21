window.jQuery = window.$ = require('jquery');
var processInclude = require('base/util');



// Event handler for clicking the country selector
$('body').on('click', '.countrySelector', function (e) {
    var url = $(this).data('href');
    var regionCode = $('.region-select .options .option.selected').data('regioncode');
    if (!regionCode) {
        regionCode = $('.Regional .sBtn-text').data('regioncode');

    }
    $.ajax({
        url: url,
        type: 'get',
        data: { regionCode: regionCode },
        success: function (res) {
            $('#countrySelector').empty().replaceWith(res);
            var countryModal = $('#countrySelector');
            countryModal.modal('show');
        },
        error: function (err) {

        }
    });
});

// Event handler for clicking a country option
$('body').on('click', '.country-select .options .option', function (e) {
    var countryText = $(this).text().replace(/\s+/g, "");
    var selectedCountry = $('.country-select .country .sBtn-text').text().replace(/\s+/g, "");
    var countryCode = $(this).data('countrycode');
    $('.country .sBtn-text').attr('data-countryCode', countryCode);

    if (countryText === selectedCountry) {
        $(this).parent().siblings('.select-menu').removeClass('active');
        return;
    }
    var countryCode = $(this).data('countrycode');
    var url = $('.country-select').data('href');
    $.ajax({
        url: url,
        type: 'get',
        dataType: 'json',
        data: {
            countryCode: countryCode
        },
        success: function (data) {
            $('.language-select').replaceWith(data.renderedLanguageList);
        },
        error: function (err) {

        }
    });
});
// Event handler for clicking a region option
$('body').on('click', '.region-select .options .option', function (e) {
    var regionText = $(this).text().replace(/\s+/g, "");
    var selectedRegion = $('.Regional .sBtn-text').text().replace(/\s+/g, "");
    var regionCode = $(this).data('regioncode');
    $('.Regional .sBtn-text').attr('data-regioncode', regionCode);

    if (regionText === selectedRegion) {
        $(this).parent().siblings('.select-menu').removeClass('active');
        return;
    }
    var regioncode = $(this).data('regioncode');
    var url = $('.region-select').data('href');
    $.ajax({
        url: url,
        type: 'get',
        dataType: 'json',
        data: {
            regioncode: regioncode
        },
        success: function (data) {
            $('.countrylanguage').replaceWith(data.renderedCountriesList);
        },
        error: function (err) {

        }
    });
});

// Event handler for clicking a region option
$('body').on('click', '.language-select .options .option', function (e) {
    let languageCode = $(this).data('languagecode');
    $('.language .sBtn-text').attr('data-languagecode', languageCode);
});

// Event handler for submitting the country/region selection
$('body').on('click', '#countryRegion-submit', function (e) {
    var url = $(this).data('href');
    var action = $('.page').data('action');
    var queryString = $('.page').data('querystring');
    var countryFlag = $('.country-select .options .option.selected').data('flagurl');
    var countryCode = $('.country-select .options .option.selected').data('countrycode');
    var languageCode = $('.language-select .options .option.selected').data('languagecode');
    var regionCode = $('.region-select .options .option.selected').data('regioncode');
    var currentUrl = window.location.href;
    var dashboardPage = $('.dashboard-page-block').length;
    if (window.resources.preferences.siteId === 'CrunchyrollUS') {
        url = $(this).data('url');
    }
    if (!regionCode) {
        regionCode = $('.Regional .sBtn-text').data('regioncode');

    }
    if (!countryCode) {
        countryCode = $('.country-select .sBtn-text.selected').data('countrycode');
    }
    if (!countryFlag) {
        countryFlag = $('.country-select .sBtn-text.selected').data('flagurl');
    }
    if (!languageCode) {
        languageCode = $('.language-select .sBtn-text.selected').data('languagecode');
    }
    var localeCode = languageCode + "_" + countryCode;
    var currentHashTag = $('.dashboard-page-left-block .nav-link.active').data('target');
    $.spinner().start();
    $.ajax({
        url: url,
        type: 'get',
        dataType: 'json',
        data: {
            code: localeCode,
            queryString: queryString,
            action: action,
            regionCode: regionCode,
            currentUrl: currentUrl,
            dashboardPage: dashboardPage,
            currentHashTag: currentHashTag
        },
        success: function (response) {
            $('#countrySelector').modal('hide');
            if (response && response.redirectUrl) {
                window.location.href = response.redirectUrl;
            }
            $('.countrySelector .icons').attr('src', countryFlag);
            $.spinner().stop();
        },
        error: function () {
            $.spinner().stop();
        }
    });
});
// Event handler for canceling the country/region selection
$('body').on('click', '.countryRegion-btn-block .cancel', function (e) {
    var countryModal = $('#countrySelector');
    countryModal.modal('hide');
});
// Event handler for toggling the select menu
$('body').on('click', '.select-menu .select-btn', function () {
    $(this).parent().toggleClass('active');
    $(this).parent().siblings('.select-menu').removeClass('active');

    $(this).parent().siblings('.countrylanguage').find('.select-menu').removeClass('active');

    if ($(this).hasClass('region-btn')) {
        var currentRegion = $('.Regional .sBtn-text').attr('data-regioncode');
        $(this).parent().find(".option").removeClass('selected');
        $('.region-select .option[data-regioncode="' + currentRegion + '"]').addClass('selected');
    }

    if ($(this).hasClass('country-btn')) {
        var currentCountry = $('.country .sBtn-text').attr('data-countrycode');

        $(this).parent().find(".option").removeClass('selected');
        $('.country-select .option[data-countrycode="' + currentCountry + '"]').addClass('selected');
    }

    if ($(this).hasClass('language-btn')) {
        var currentlang = $('.language .sBtn-text').attr('data-languagecode');
        $(this).parent().find(".option").removeClass('selected');
        $('.language-select .option[data-languagecode="' + currentlang + '"]').addClass('selected');
    }

});
// Event handler for selecting an option
$('body').on('click', '.country-select .option, .language-select .option , .region-select .option', function () {
    $(this).closest('.select-menu').find(".sBtn-text.selected").removeClass("selected");
    $(this).parent().find('.selected').removeClass('selected');
    $(this).addClass('selected');
    let selectedOption = $(this).text();
    $(this).parent().parent().find(".sBtn-text").text(selectedOption);
    $(this).closest('.select-menu').removeClass("active");
})
// Event handler for closing the select menu when clicking outside
$(document).click(function (e) {
    if (!$(e.target).closest('.select-menu').hasClass('select-menu')) {
        $(this).find('#countrySelector .select-menu').removeClass("active");
    }
});
// Check if the country selector popup is enabled and show it on page load if needed

if (window.resources.preferences.iscountrySelectorPopupEnabled) {
    $(document).ready(function () {
        // Perform the AJAX request on page load
        var action = $('.page').data('action');
        // Show the popup if it hasn't been shown before and the action matches certain criteria
        if (!localStorage.getItem('countrySelectorShown') && (action == 'Cart-Show' || action == 'Search-Show' || action == 'Home-Show' || action == 'Product-Show')) {
            var url = $('.updateRedirectUrl').data('href');
            $.ajax({
                url: url,
                method: 'GET',
                success: function (res) {
                    // Handle the response
                    if (res !== null && res !== '') {
                        $('#countrySelector').empty().replaceWith(res);
                        var countryModal = $('#countrySelector');
                        countryModal.modal('show');
                        localStorage.setItem('countrySelectorShown', 'true');
                    }
                },
                error: function (error) {
                    localStorage.setItem('countrySelectorShown', 'true');
                    console.error(error);
                }
            });
        }

    });
}

let buffer = '';  // Buffer to store the typed characters
let bufferTimeout;  // Timeout to reset the buffer
let currentIndex = -1;  // Initialize the index to -1, indicating no selection
let lastKey = '';

$('body').on('keyup','#countrySelector', function(e) {
    var $activeMenu = $('.chooseYourCountryRegion .select-menu.active');

    if ($activeMenu.hasClass('active')) {
        value = String.fromCharCode(e.which).toLowerCase();

        // Reset the buffer timeout on every key press
        clearTimeout(bufferTimeout);
        bufferTimeout = setTimeout(() => {
            buffer = '';  // Reset buffer after a timeout
        }, 500);  // Adjust the timeout duration as needed

        // Append the current character to the buffer
        buffer += value;

        //Check if the current key is different from the last key
        if (value !== lastKey) {
            currentIndex = -1;  // Reset the index if a different key is pressed
            lastKey = value;  // Update the last key pressed
        }

        let options = $activeMenu.find('.options .option');
        let matchingOptions = [];

        // Find all options that match the buffer
        options.each(function(index) {
            if ($(this).find('button').text().trim().toLowerCase().indexOf(buffer) == 0) {
                matchingOptions.push({ option: $(this), index: index });
            }
        });

        // If there are matching options, cycle through them
        if (matchingOptions.length > 0) {
            // Increment the index to move to the next matching option
            currentIndex = (currentIndex + 1) % matchingOptions.length;

            let selectedOption = matchingOptions[currentIndex].option;
            let searchVal = selectedOption.find('button').text();

            let regionSearchCode = selectedOption.data('regioncode');
            $('.Regional .sBtn-text').attr('data-regioncode', regionSearchCode);
            let countrySearchCode = selectedOption.data('countrycode');
            $('.country .sBtn-text').attr('data-countrycode', countrySearchCode);
            let languageSearchCode = selectedOption.data('languagecode');
            $('.language .sBtn-text').attr('data-languagecode', languageSearchCode);

            // Update the select menu text
            selectedOption.closest('.select-menu').find('.sBtn-text').text(searchVal);

            // Remove active and selected classes from all options
            options.removeClass('selected');

            // Add active and selected classes to the current matching option
            selectedOption.addClass('selected');

            // Scroll to the selected option
            let scrollTop = selectedOption.position().top + selectedOption.parent().scrollTop();
            selectedOption.parent().scrollTop(scrollTop);
        }

        if (e.keyCode === 13) { // Enter key

            if($(e.target).hasClass('sBtn-text')){
                return;
            }
            if ($('.region-select').hasClass('active')) {
                var regioncode = $('.region-select .options .selected').data('regioncode');
                var url = $('.region-select').data('href');
                $.ajax({
                    url: url,
                    type: 'get',
                    dataType: 'json',
                    data: {
                        regioncode: regioncode
                    },
                    success: function (data) {
                        $('.countrylanguage').replaceWith(data.renderedCountriesList);
                        $('.select-menu').removeClass('active');
                    }
                });
            }

            if ($('.country-select').hasClass('active')) {
                var countryCode = $('.country-select .options .selected').data('countrycode');
                var url = $('.country-select').data('href');

                $.ajax({
                    url: url,
                    type: 'get',
                    dataType: 'json',
                    data: {
                        countryCode: countryCode
                    },
                    success: function(data) {
                        $('.language-select').replaceWith(data.renderedLanguageList);
                        $('.select-menu').removeClass('active');
                    }
                });
            }

            if ($('.language-select').hasClass('active')) {
                $('.select-menu').removeClass('active');
            }

        }
    }
});
