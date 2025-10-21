'use strict';

$(document).ready(function () {
    var itemsection = $('.brands__content .brands__group');
    var brandarray = [];
    for (var i = 0; i < itemsection.length; i++) {
        var eachbrand = itemsection[i];
        var innereachbrand = $(itemsection[i]).find('.brand--each');
        for (var j = 0; j < innereachbrand.length; j++) {
            var brand = $(innereachbrand[j]).find('span').html();
            var brandName = brand.trim();
            brandarray.push(brandName);
        }
    }

    $.widget("app.autocomplete", $.ui.autocomplete, {
        _renderItem: function(ul, item) {
            // Replace the matched text with a custom span. This
            // span uses the class found in the "highlightClass" option.
            var re = new RegExp("(" + this.term + ")", "gi"),
                cls = this.options.highlightClass,
                template = "<span class='" + cls + "'>$1</span>",
                label = item.label.replace(re, template),
                $li = $("<li/>").appendTo(ul);

            // Create and return the custom menu item content.
            $("<a/>").html(label).appendTo($li);
            return $li;
        }
    });

    $("#inputbrand").autocomplete({
        appendTo: ".brand-autocomplete",
        source: function(req, responseFn) {
            var matcher = new RegExp("^" + $.ui.autocomplete.escapeRegex(req.term.toLowerCase()), "i");
            var brandValue =  $.grep(brandarray, function (value) {
                return matcher.test(value.label || value.value || value);
            });
            responseFn(brandValue);
        },
        highlightClass: "brand-bold-text",
        position: {
            my: "left+0 top+0",
        },
        select: function(event, ui) {
            brandName = ui.item.value;
            brandName = brandName.replace(/\s+/g, '-').toLowerCase();
            $('.brand-textbox .initial-button').addClass('active-button');
            document.getElementById(brandName).click();
        }
    }).autocomplete("widget").addClass("all_brands container");

    $('#inputbrand').on('keyup', function() {
        var inputBrand = $(this).val();
        var brandResult;
        for (var i = 0; i < brandarray.length; i++) {
            if (brandarray[i] == inputBrand) {
                brandResult = "found";
                break;
            } else {
                var brandResult = "not-found";
            }
        }
        if (brandResult == "found") {
            $('.brand-textbox .initial-button').addClass('active-button');
            $('.initial-button').attr("disabled", false);
        } else {
            $('.brand-textbox .initial-button').removeClass('active-button');
            $('.initial-button').attr("disabled", true);
        }
    });


    $('.initial-button').on('click', function() {
        var brandName = $('#inputbrand').val().toLowerCase();
        brandName = brandName.replace(/\s+/g, '-');
        document.getElementById(brandName).click();
    });

    //Hover over brand alphabets
    var clicked = false;
    var value;
    $('.brands__group:first-child').addClass('d-flex');
    $('.brand-letters .brand-words').hover(
        function() {
            if (clicked == false) {
                $('.brands__group').addClass('d-none').removeClass('d-flex');
                value = $(this).attr('id');
                if ($(value + ' span').length > 0 ) {
                    $(value).removeClass('d-none').addClass('d-flex');
                    $(this).addClass('hover-active');
                }
            }
        },
        function() {
            if (clicked == false) {
                $(this).removeClass('hover-active');
            }
        }
    );

    $(".brand-letters .brand-words").click(function() {
        if ($('.brands__group').is(':visible')) {
            $('.brands__group').removeClass('d-flex').addClass('d-none');
            $('.brand-words').removeClass('hover-active');
        }
        value = $(this).attr('id');
        if ($(value + ' span').length > 0 ) {
            $(value).removeClass('d-none').addClass('d-flex');
            $(this).addClass('hover-active');
            clicked = true;
        }
    });
});
