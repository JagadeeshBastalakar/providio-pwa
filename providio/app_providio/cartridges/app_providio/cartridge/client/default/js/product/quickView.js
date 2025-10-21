'use strict';

/* eslint no-plusplus: ["error", { "allowForLoopAfterthoughts": true }] */

var base = require('base/product/quickView');

/**
 * Generates the modal window on the first call.
 *
 */
function getModalHtmlElement() {
    if ($('#quickViewModal').length !== 0) {
        $('#quickViewModal').remove();
    }
    var htmlString = '<!-- Modal -->'
        + '<div class="modal fade" id="quickViewModal" role="dialog">'
        + '<span class="enter-message sr-only" ></span>'
        + '<div class="modal-dialog quick-view-dialog">'
        + '<!-- Modal content-->'
        + '<div class="modal-content">'
        + '<div class="modal-header">'
        + '    <a class="full-pdp-link" href=""></a>'
        + '    <button type="button" class="close pull-right" data-dismiss="modal">'
        + '        <span aria-hidden="true">&times;</span>'
        + '        <span class="sr-only"> </span>'
        + '    </button>'
        + '</div>'
        + '<div class="modal-body"></div>'
        + '<div class="modal-footer"></div>'
        + '</div>'
        + '</div>'
        + '</div>';
    $('body').append(htmlString);
}

/**
 * Disables the addtocart button based on the attibutes selected
 */
function selectedSizeStyle() {
    var addToCartGlobl = $('.add-to-cart-global')[0];
    var dataAttributesList = $('.modal-body .detail-panel .attributes div[data-attr]');
    if (dataAttributesList.length === 1) {
        addToCartGlobl.disabled = false;
        var selectBox = $('.swatch-attr-style');
        if (selectBox?.length > 0) {
            for (var i = 0; i < selectBox.length; i++) {
                if (selectBox[i].classList.contains('selectable')) {
                    addToCartGlobl.disabled = false;
                    break;
                } else {
                    addToCartGlobl.disabled = true;
                }
            }
        }
    } else if (dataAttributesList.length > 1) {
        var sizeSwatchStyle = window.resources.preferences.swatchSizeStyle;
        if (sizeSwatchStyle && sizeSwatchStyle === 'false') {
            if (addToCartGlobl) {
                if ($('.detail-panel .select-size option[selected]').length > 0) {
                    addToCartGlobl.disabled = false;
                } else {
                    addToCartGlobl.disabled = true;
                }
            }
        } else if (sizeSwatchStyle && sizeSwatchStyle === 'true') {
            if (addToCartGlobl) {
                var swatchSize = $('.detail-panel .select-size')[0].children;
                for (var j = 0; j < swatchSize.length; j++) {
                    if (swatchSize[j].classList.contains('selected')) {
                        addToCartGlobl.disabled = false;
                        break;
                    } else {
                        addToCartGlobl.disabled = true;
                    }
                }
            }
        }
    }
}

/**
 * Parse HTML code in Ajax response
 *
 * @param {string} html - Rendered HTML from quickview template
 * @return {QuickViewHtml} - QuickView content components
 */
function parseHtml(html) {
    var $html = $('<div>').append($.parseHTML(html));

    var body = $html.find('.product-quickview');
    var footer = $html.find('.modal-footer').children();

    return { body: body, footer: footer };
}

/**
 * replaces the content in the modal window on for the selected product variation.
 * @param {string} selectedValueUrl - url to be used to retrieve a new product model
 */
function fillModalElement(selectedValueUrl) {
    $('.modal-body').spinner().start();
    $.ajax({
        url: selectedValueUrl,
        method: 'GET',
        dataType: 'json',
        success: function (data) {
            var parsedHtml = parseHtml(data.renderedTemplate);

            // added quick-view-dialog to base since findInStoreModal dulplicates QV content
            $('.quick-view-dialog .modal-body').empty();
            $('.quick-view-dialog .modal-body').html(parsedHtml.body);
            $('.quick-view-dialog .modal-footer').html(parsedHtml.footer);
            $('.quick-view-dialog .full-pdp-link').text(data.quickViewFullDetailMsg);
            $('#quickViewModal .full-pdp-link').attr('href', data.productUrl);
            $('#quickViewModal .size-chart').attr('href', data.productUrl);
            $('#quickViewModal .modal-header .close .sr-only').text(data.closeButtonText);
            $('#quickViewModal .enter-message').text(data.enterDialogMessage);
            $('#quickViewModal').modal('show');
            $('body').trigger('quickview:ready');

            var colorSwatchStyle = window.resources.preferences.colorSwatch;
            // Checks the style of the color attribute
            if (colorSwatchStyle && (colorSwatchStyle === 'swatch Dropdown' || colorSwatchStyle === 'swatch color with name')) {
                selectedSizeStyle();
            }

            // Removing BuyNow Button for Product Set from QuickView Modal
            if (data.product.productType == 'set' && data.action == 'Product-ShowQuickView') {
                $('button.buy-now').addClass('d-none');
                $('.add-to-cart').removeClass('col-12 col-sm-6');
                $('.add-to-cart').addClass('flex-grow-1');
            }

            $.spinner().stop();
            $('body').trigger('init:adyenGooglepay');
        },
        error: function () {
            $.spinner().stop();
        }
    });
}

// avoid spinner on quantity update
base.beforeUpdateAttribute = function () {
    $('body').on('product:beforeAttributeSelect', function () {
        // $('.modal.show .modal-content').spinner().start();
    });
};

base.showQuickview = function () {
    $('body').on('click', '.quickview', function (e) {
        e.preventDefault();
        var selectedValueUrl = $(this).closest('a.quickview').attr('href');
        $(e.target).trigger('quickview:show');
        getModalHtmlElement();
        fillModalElement(selectedValueUrl);
    });
};

module.exports = base;
