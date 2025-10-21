'use strict';
var base = require('../product/base');
var baseWishlist = require('wishList/wishlist/wishlist');

/**
 * Generates the modal window on the first call.
 *
 */
function getModalHtmlElement() {
    if ($('#editProductModal').length !== 0) {
        $('#editProductModal').remove();
    }
    var htmlString = '<!-- Modal -->'
        + '<div class="modal fade" id="editWishlistProductModal" tabindex="-1" role="dialog">'
        + '<span class="enter-message sr-only" ></span>'
        + '<div class="modal-dialog quick-view-dialog">'
        + '<!-- Modal content-->'
        + '<div class="modal-content">'
        + '<div class="modal-header">'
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
 * Parses the html for a modal window
 * @param {string} html - representing the body and footer of the modal window
 *
 * @return {Object} - Object with properties body and footer.
 */
function parseHtml(html) {
    var $html = $('<div>').append($.parseHTML(html));

    var body = $html.find('.product-quickview');
    var footer = $html.find('.modal-footer').children();

    return { body: body, footer: footer };
}

/**
 * replaces the content in the modal window for product variation to be edited.
 * @param {string} editProductUrl - url to be used to retrieve a new product model
 */
function fillModalElement(editProductUrl) {
    $('#editWishlistProductModal').spinner().start();

    $.ajax({
        url: editProductUrl,
        method: 'GET',
        dataType: 'json',
        success: function (data) {
            var parsedHtml = parseHtml(data.renderedTemplate);

            $('#editWishlistProductModal .modal-body').empty();
            $('#editWishlistProductModal .modal-body').html(parsedHtml.body);
            $('#editWishlistProductModal .modal-footer').html(parsedHtml.footer);

            // Set Selected Values for Color
            var productCustomProps = data.product.customProps;
            if (productCustomProps && (productCustomProps.color || productCustomProps.refinementColor)) {
                if ( $('.select-color-swatch').length) {
                    base.updateColorAttribute();
                }
            }

            $('#editWishlistProductModal .modal-header .close .sr-only').text(data.closeButtonText);
            $('#editWishlistProductModal .enter-message').text(data.enterDialogMessage);
            $('#editWishlistProductModal').modal('show');
            $('body').trigger('editwishlistproduct:ready');
            var updateToCart = $('.update-cart-product-global')[0];
            if (updateToCart) {
                if ($('.detail-panel .select-color-swatch') && $('.detail-panel .select-color-swatch').val() == "null") {
                    updateToCart.disabled = true;
                }
            }

            $.spinner().stop();
        },
        error: function () {
            $('#editWishlistProductModal').spinner().stop();
        }
    });
}

baseWishlist.viewProductViaEdit = function () {
    $('body').on('click', '.edit-add-to-wishlist .edit', function (e) {
        e.preventDefault();
        var $productCard = $(this).closest('.card.product-info');
        if ($productCard.length > 0 && $productCard.find('.selected-store-address').length > 0) {
            if(!$productCard.find('.selected-store-address').attr('data-store-id')) {
                $productCard.find('.btn-find-in-store').trigger('click');
                return;
            }
        }

        var editProductUrl = $(this).attr('href');
        $(e.target).trigger('editwishlistproduct:show');
        getModalHtmlElement();
        fillModalElement(editProductUrl);
    });
};

baseWishlist.viewProductViaSelectAttribute = function () {
    $('body').on('click', '.select-attributes-btn', function (e) {
        e.preventDefault();

        if ($(this).hasClass("no-store-selected")) {
            $(this).closest('.card.product-info').find('.btn-find-in-store').trigger('click');
            return;
        }

        var editProductUrl = $(this).data('get-product-url');
        getModalHtmlElement();
        fillModalElement(editProductUrl);
    });
};

baseWishlist.addToCartFromWishlist = function () {
    $('body').on('click', '.add-to-cart', function () {
        var pid;
        var addToCartUrl;
        var pidsQty;

        $('body').trigger('product:beforeAddToCart', this);

        pid = $(this).data('pid');
        addToCartUrl = $(this).data('url');
        pidsQty = parseInt($(this).closest('.product-info').find('.quantity').val(), 10);
        var storeId = null;
        var $productCard = $(this).closest('.card.product-info');
        if ($productCard.length > 0 && $productCard.find('.pdp-delivery-options-store').length > 0 && $productCard.find('.pdp-delivery-options-store').prop('checked') == true) {
            storeId = $productCard.find('.selected-store-address').attr('data-store-id');
        }
        var form = {
            pid: pid,
            storeId: storeId,
            quantity: pidsQty
        };

        if ($(this).data('option')) {
            form.options = JSON.stringify($(this).data('option'));
        }
        var $targetButton = $(this).closest('.product-info').find('.line-item-header').find('.remove-from-wishlist').last();
        $(this).trigger('updateAddToCartFormData', form);
        if (addToCartUrl) {
            $.ajax({
                url: addToCartUrl,
                method: 'POST',
                data: form,
                success: function (data) {
                    handlePostCartAdd(data);
                    $('body').trigger('product:afterAddToCart', data);
                    $targetButton.trigger('click');
                    $.spinner().stop();
                    base.miniCartReportingUrl(data.reportingURL, data.error);
                    // $('.remove-from-wishlist').trigger('click');

                },
                error: function () {
                    $.spinner().stop();
                }
            });
        }
    });
};

function handlePostCartAdd(response) {
    $('.minicart').trigger('count:update', response);
    var messageType = response.error ? 'alert-danger' : 'alert-success';

    if ($('.add-to-cart-messages').length === 0) {
        $('body').append(
            '<div class="add-to-cart-messages"></div>'
        );
    }

    $('.add-to-cart-messages').append(
        '<div class="alert ' + messageType + ' add-to-basket-alert text-center" role="alert">'
        + response.message
        + '</div>'
    );

    setTimeout(function () {
        $('.add-to-basket-alert').remove();
    }, 5000);
}

baseWishlist.removeFromWishlist = function () {
    $('body').on('click', '.remove-from-wishlist', function (e) {
        e.preventDefault();
        var url = $(this).data('url');
        var elMyAccount = $('.account-wishlist-item').length;

        // If user is in my account page, call removeWishlistAccount() end point, re-render wishlist cards
        if (elMyAccount > 0) {
            $('.wishlist-account-card').spinner().start();
            $.ajax({
                url: url,
                type: 'get',
                dataType: 'html',
                data: {},
                success: function (html) {
                    $('.wishlist-account-card>.card').remove();
                    $('.wishlist-account-card').append(html);
                    if ($('.wishlistCountAccount') && $('.wishlistCountAccount').val()) {
                        $('.wishlist span.wishlistCount').html($('.wishlistCountAccount').val());
                    }
                    $('.wishlist-account-card').spinner().stop();
                },
                error: function () {
                    var $elToAppend = $('.wishlist-account-card');
                    $elToAppend.spinner().stop();
                    var msg = $elToAppend.data('error-msg');
                    displayErrorMessage($elToAppend, msg);
                }
            });
        // else user is in wishlist landing page, call removeProduct() end point, then remove this card
        } else {
            $.spinner().start();
            $.ajax({
                url: url,
                type: 'get',
                dataType: 'json',
                data: {},
                success: function (data) {
                    if (data.wishlistCount >= 0) {
                        $('.wishlist span.wishlistCount').html(data.wishlistCount);
                    }
                    var pageNumber = $('.wishlistItemCardsData').data('page-number') - 1;
                    renderNewPageOfItems(pageNumber, false);
                },
                error: function () {
                    $.spinner().stop();
                    var $elToAppendWL = $('.wishlistItemCards');
                    var msg = $elToAppendWL.data('error-msg');
                    displayErrorMessage($elToAppendWL, msg);
                }
            });
        }
    });
};

function displayErrorMessage($elementAppendTo, msg) {
    if ($('.remove-from-wishlist-messages').length === 0) {
        $elementAppendTo.append(
            '<div class="remove-from-wishlist-messages "></div>'
        );
    }
    $('.remove-from-wishlist-messages')
        .append('<div class="remove-from-wishlist-alert text-center alert-danger">' + msg + '</div>');

    setTimeout(function () {
        $('.remove-from-wishlist-messages').remove();
    }, 3000);
}

function renderNewPageOfItems(pageNumber, spinner, focusElementSelector) {
    var publicView = $('.wishlistItemCardsData').data('public-view');
    var listUUID = $('.wishlistItemCardsData').data('uuid');
    var url = $('.wishlistItemCardsData').data('href');
    if (spinner) {
        $.spinner().start();
    }
    var scrollPosition = document.documentElement.scrollTop;
    var newPageNumber = pageNumber;
    $.ajax({
        url: url,
        method: 'get',
        data: {
            pageNumber: ++newPageNumber,
            publicView: publicView,
            id: listUUID
        }
    }).done(function (data) {
        $('.wishlistItemCards').empty();
        $('body .wishlistItemCards').append(data);

        if (focusElementSelector) {
            $(focusElementSelector).focus();
        } else {
            document.documentElement.scrollTop = scrollPosition;
        }
    }).fail(function () {
        $('.more-wl-items').remove();
    });
    $.spinner().stop();
}

/**
 * This function is overrided to get optionId , optionVal and passing in form.
 */
baseWishlist.updateWishListItem = function () {
    $('body').on('click', '.btn-update-wishlist-product', function (e) {
        e.preventDefault();

        var updateButtonBlock = $(this).closest('.wishlist-item-update-button-block').find('.update-wishlist-url');
        var updateProductUrl = updateButtonBlock.val();
        var uuid = updateButtonBlock.data('uuid');

        var optionId = $(this).closest('.product-detail').find('.product-option').attr('data-option-id');
        var optionVal = $(this).closest('.product-detail').find('.options-select option:selected').attr('data-value-id');

        optionId = optionId || null;
        optionVal = optionVal || null;
        var form = {
            uuid: uuid,
            pid: base.getPidValue($(this)),
            optionId : optionId,
            optionVal : optionVal
        };

        $('#editWishlistProductModal').spinner().start();

        $.ajax({
            url: updateProductUrl,
            type: 'post',
            context: this,
            data: form,
            dataType: 'json',
            success: function () {
                $.spinner().start();
                $('#editWishlistProductModal').spinner().stop();
                $('#editWishlistProductModal').remove();
                $('.modal-backdrop').remove();
                $('body').removeClass('modal-open');
                var pageNumber = $('.wishlistItemCardsData').data('page-number') - 1;
                renderNewPageOfItems(pageNumber, false, '.product-info .edit-add-to-wishlist .edit:first');
            },
            error: function () {
                var msg = $('.btn-update-wishlist-product').data('error-msg');

                $('#editWishlistProductModal').spinner().stop();
                $('#editWishlistProductModal').remove();
                $('.modal-backdrop').remove();
                $('body').removeClass('modal-open');

                if ($('.update-wishlist-messages').length === 0) {
                    $('body').append(
                        '<div class="update-wishlist-messages "></div>'
                    );
                }

                $('.update-wishlist-messages')
                    .append('<div class="update-wishlist-alert text-center alert-danger">' + msg + '</div>');

                setTimeout(function () {
                    $('.update-wishlist-messages').remove();
                }, 5000);
            }
        });
    });
}

module.exports = baseWishlist;