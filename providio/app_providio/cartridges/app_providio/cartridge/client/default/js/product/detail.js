'use strict';
var base = require('./base');
var baseDetail = require('base/product/detail');
var baseWishlist = require('wishList/product/wishlist');
var stripeBuynow = require('./stripeBuynow');

function getOptions($productContainer) {
    var options = $productContainer
        .find('.product-option')
        .map(function () {
            var $elOption = $(this).find('.options-select');
            var urlValue = $elOption.val();
            var selectedValueId = $elOption.find('option[value="' + urlValue + '"]')
                .data('value-id');
            return {
                optionId: $(this).data('option-id'),
                selectedValueId: selectedValueId
            };
        }).toArray();

    return JSON.stringify(options);
}

function getAddToCartUrl() {
    return $('.add-to-cart-url').val();
}


function getChildProducts() {
    var childProducts = [];
    $('.bundle-item').each(function () {
        childProducts.push({
            pid: $(this).find('.product-id').text() || $(this).data('pid'),
            quantity: parseInt($(this).find('.quantity').data('quantity'), 10)
        });
    });

    return childProducts.length ? JSON.stringify(childProducts) : [];
}

function chooseBonusProducts(data) {
    $('.modal-body').spinner().start();

    if ($('#chooseBonusProductModal').length !== 0) {
        $('#chooseBonusProductModal').remove();
    }
    var bonusUrl;
    if (data.bonusChoiceRuleBased) {
        bonusUrl = data.showProductsUrlRuleBased;
    } else {
        bonusUrl = data.showProductsUrlListBased;
    }

    var htmlString = '<!-- Modal -->' +
        '<div class="modal fade" id="chooseBonusProductModal" tabindex="-1" role="dialog">' +
        '<span class="enter-message sr-only" ></span>' +
        '<div class="modal-dialog choose-bonus-product-dialog" ' +
        'data-total-qty="' + data.maxBonusItems + '"' +
        'data-UUID="' + data.uuid + '"' +
        'data-pliUUID="' + data.pliUUID + '"' +
        'data-addToCartUrl="' + data.addToCartUrl + '"' +
        'data-pageStart="0"' +
        'data-pageSize="' + data.pageSize + '"' +
        'data-moreURL="' + data.showProductsUrlRuleBased + '"' +
        'data-bonusChoiceRuleBased="' + data.bonusChoiceRuleBased + '">' +
        '<!-- Modal content-->' +
        '<div class="modal-content">' +
        '<div class="modal-header">' +
        '    <span class="">' + data.labels.selectprods + '</span>' +
        '    <button type="button" class="close pull-right" data-dismiss="modal">' +
        '        <span aria-hidden="true">&times;</span>' +
        '        <span class="sr-only"> </span>' +
        '    </button>' +
        '</div>' +
        '<div class="modal-body"></div>' +
        '<div class="modal-footer"></div>' +
        '</div>' +
        '</div>' +
        '</div>';
    $('body').append(htmlString);
    $('.modal-body').spinner().start();

    $.ajax({
        url: bonusUrl,
        method: 'GET',
        dataType: 'json',
        success: function (response) {
            var parsedHtml = parseHtml(response.renderedTemplate);
            $('#chooseBonusProductModal .modal-body').empty();
            $('#chooseBonusProductModal .enter-message').text(response.enterDialogMessage);
            $('#chooseBonusProductModal .modal-header .close .sr-only').text(response.closeButtonText);
            $('#chooseBonusProductModal .modal-body').html(parsedHtml.body);
            $('#chooseBonusProductModal .modal-footer').html(parsedHtml.footer);
            $('#chooseBonusProductModal').modal('show');
            $.spinner().stop();
        },
        error: function () {
            $.spinner().stop();
        }
    });
}

function handlePostCartAdd(response) {
    $('.minicart').trigger('count:update', response);
    var messageType = response.error ? 'alert-danger' : 'alert-success';
    // show add to cart toast
    if (response.newBonusDiscountLineItem &&
        Object.keys(response.newBonusDiscountLineItem).length !== 0) {
        chooseBonusProducts(response.newBonusDiscountLineItem);
    } else {
        if ($('.add-to-cart-messages').length === 0) {
            $('body').append(
                '<div class="add-to-cart-messages"></div>'
            );
        }

        $('.add-to-cart-messages').append(
            '<div class="alert ' + messageType + ' add-to-basket-alert text-center" role="alert">' +
            response.message +
            '</div>'
        );

        setTimeout(function () {
            $('.add-to-basket-alert').remove();
        }, 5000);
    }
}

function displayMessage(data, button) {
    $.spinner().stop();
    var status;
    if (data.success) {
        status = 'alert-success';
    } else {
        status = 'alert-danger';
    }

    if ($('.add-to-wishlist-messages').length === 0) {
        $('body').append(
            '<div class="add-to-wishlist-messages "></div>'
        );
    }
    $('.add-to-wishlist-messages')
        .append('<div class="add-to-wishlist-alert text-center ' + status + '">' + data.msg + '</div>');

    setTimeout(function () {
        $('.add-to-wishlist-messages').remove();
        button.removeAttr('disabled');
    }, 5000);
}

// On BuyNow modal place order button click, making a call to StripePayments-CardPaymentSubmitOrder to handling Payment
function handleStripeCardSubmitOrder() {
    var reqUrl = $('.buynow-placeorder-stripePayment').attr('value');
    $.spinner().start();

    $.ajax({
        url: reqUrl,
        method: 'POST',
        data: {
            csrf_token: $('[name="csrf_token"]').val()
        },
        success: function (data) {
            if (data.error) {
                if (data.errorMessage) {
                    alert(data.errorMessage);
                }
                // refresh the page for PDP
                window.location.reload();
            } else {
                window.localStorage.setItem('stripe_pe_continueurl', data.continueUrl);
                window.localStorage.setItem('stripe_pe_orderid', data.orderID);
                window.localStorage.setItem('stripe_pe_ordertoken', data.orderToken);

                if (data.requires_action) {
                    stripeBuynow.handleStripeRequiresActionResponse(data);
                } else {
                    stripeBuynow.redirectToCheckoutSummaryPage();
                }
            }
            $.spinner().stop();
        },
        error: function () {
            $.spinner().stop();
        }
    });
}

/**
* This function is used to remove the temprory basket created for buynow.
*/
function removeTempBasket(url) {
    $.ajax({
        url: url,
        method: 'GET',
        success: function (data) {
            $('#buyNowModal').modal('hide');
            $.spinner().stop();
        },
        error: function () {
            $.spinner().stop();
        }
    });
}

baseDetail.updateAttributesAndDetails = function () {
    $('body').on('product:statusUpdate', function (e, data) {
        //updates product name and brand
        if ($('.product-detail .product-name').length) {
            $('.product-name').text(data.productName);
        }
        if ($('.product-detail .brand-name').length) {
            $('.brand-name').text(data.brand);
        }

        var $productContainer = $('.product-detail');

        $productContainer.find('.description-and-detail .product-attributes')
            .empty()
            .html(data.attributesHtml);

        if (data.shortDescription) {
            $productContainer.find('.description-and-detail .description')
                .removeClass('hidden-xl-down');
            $productContainer.find('.description-and-detail .description .content')
                .empty()
                .html(data.shortDescription);
        } else {
            $productContainer.find('.description-and-detail .description')
                .addClass('hidden-xl-down');
        }

        if (data.longDescription) {
            $productContainer.find('.description-and-detail .details')
                .removeClass('hidden-xl-down');
            $productContainer.find('.description-and-detail .details .content')
                .empty()
                .html(data.longDescription);
        } else {
            $productContainer.find('.description-and-detail .details')
                .addClass('hidden-xl-down');
        }
        // Only for custom PDP tabs
        if ($('.description-and-detail .product-custom-attributes').length > 0 && data.customCategoryTabHtml) {
            $('.description-and-detail .product-custom-attributes').remove();
            $(".description-and-detail #myTabContent").append(data.customCategoryTabHtml);
        } else if (data.customCategoryTabHtml) {
            $productContainer.find('#myTabContent').append(data.customCategoryTabHtml);
        } else if ($('.description-and-detail .product-custom-attributes').length > 0) {
            $('.description-and-detail .product-custom-attributes').remove();
        }

        // Only for custom PDP tab ID
        if ($('.description-and-detail .custom-product-tab-li').length > 0 && data.customCategoryTabIDHtml) {
            $('.description-and-detail .custom-product-tab-li').remove();
            $(".description-and-detail #myTab").append(data.customCategoryTabIDHtml);
            $(".description-and-detail #myTab li:first a").trigger("click");
        } else if (data.customCategoryTabIDHtml) {
            $productContainer.find('#myTab').append(data.customCategoryTabIDHtml);
            $(".description-and-detail #myTab li:first a").trigger("click");
        } else if ($('.description-and-detail .custom-product-tab-li').length > 0) {
            $('.description-and-detail .custom-product-tab-li').remove();
            $(".description-and-detail #myTab li:first a").trigger("click");
        }
    });

    // Thumbnail refresh after ajax update
    $('body').on('product:afterAttributeSelect', function () {
        setTimeout(function () {
            $(document).find('.product-thumbnail-slick').slick('refresh');
        }, 1000);
    });
};

// avoid spinner on quantity update, removed product:beforeAttributeSelect from base
baseDetail.showSpinner = function () {
    $('body').on('product:beforeAddToCart', function () {
        $.spinner().start();
    });
};

baseDetail.productZoom = function () {
    if ($(window).width() > 1024) {
        $('.easyzoom').easyZoom();
    }
};


baseDetail.availability = function () {
    $(document).on('change', '.quantity-select', function (e) {
        e.preventDefault();

        var $productContainer = $(this).closest('.product-detail');
        if (!$productContainer.length) {
            $productContainer = $(this).closest('.modal-content').find('.product-quickview');
        }

        if ($('.bundle-items', $productContainer).length === 0) {
            base.attributeSelect($(e.currentTarget).find('option:selected').data('url'),
                $productContainer);
        }
    });
};

baseDetail.addToCart = function () {
    $(document).on('click', 'button.add-to-cart, button.add-to-cart-global', function () {
        var addToCartUrl;
        var pid;
        var pidsObj;
        var setPids;
        var storeId = null;
        //only added this storeID for BOPIS. If storeID is null it will work as norml flow.

        $('body').trigger('product:beforeAddToCart', this);

        if ($('.set-items').length && $(this).hasClass('add-to-cart-global')) {
            setPids = [];

            $('.product-detail').each(function () {
                if (!$(this).hasClass('product-set-detail')) {
                    setPids.push({
                        pid: $(this).find('.product-id').text(),
                        qty: $(this).find('.quantity-select').val(),
                        options: getOptions($(this))
                    });
                }
            });
            pidsObj = JSON.stringify(setPids);
        }

        pid = base.getPidValue($(this));

        var $productContainer = $(this).closest('.product-detail');
        if (!$productContainer.length) {
            $productContainer = $(this).closest('.quick-view-dialog').find('.product-detail');
        }
        if ($('#delivery-options-store').prop('checked') == true) {
            storeId = $('.selected-store-address').attr('data-store-id');
        }

        addToCartUrl = getAddToCartUrl();

        var form = {
            pid: pid,
            pidsObj: pidsObj,
            storeId: storeId,
            childProducts: getChildProducts(),
            quantity: base.getQuantitySelected($(this))
        };
        if (window.resources.preferences.listrakCartridgeEnabled == 'true') {
            form.format = 'ajax';
        }

        if (!$('.bundle-item').length) {
            form.options = getOptions($productContainer);
        }

        $(this).trigger('updateAddToCartFormData', form);
        if (addToCartUrl) {
            $.ajax({
                url: addToCartUrl,
                method: 'POST',
                data: form,
                success: function (data) {
                    handlePostCartAdd(data); // function is not exported from base
                    $('body').trigger('product:afterAddToCart', data);
                    $.spinner().stop();
                    base.miniCartReportingUrl(data.reportingURL);
                },
                error: function () {
                    $.spinner().stop();
                }
            });
        }
    });
};

baseDetail.addToWishlist = function () {
    $('.add-to-wish-list').on('click', function (e) {
        e.preventDefault();
        var url = $(this).data('href');
        var button = $(this);
        var pid = $(this).closest('.product-detail').find('.product-id').html();
        var optionId = $(this).closest('.product-detail').find('.product-option').attr('data-option-id');
        var optionVal = $(this).closest('.product-detail').find('.options-select option:selected').attr('data-value-id');
        var gtmData = $(this).closest('.product-detail').attr('data-gtmdata') ? JSON.parse($(this).closest('.product-detail').attr('data-gtmdata')) : '' ;
        optionId = optionId || null;
        optionVal = optionVal || null;
        if (!url || !pid) {
            return;
        }

        $.spinner().start();
        $(this).attr('disabled', true);
        $.ajax({
            url: url,
            type: 'post',
            dataType: 'json',
            data: {
                pid: pid,
                optionId: optionId,
                optionVal: optionVal
            },
            success: function (data) {
                if (data.wishlistCount >= 0) {
                    $('.wishlist span.wishlistCount').html(data.wishlistCount);
                }
                displayMessage(data, button);
                $('.add-to-wish-list').empty().append('<i class="fa fa-heart fa-stack-5x"></i> ' + '<span>' + window.resources.properties.wishlistMessage + '</span>');
                $('body').trigger('ga:event', {
                    callback: 'addToWishlist',
                    data: {data: gtmData}
                });

                if (window.resources.preferences.isGTMEnabled) {
                    $('body').trigger('gtm:addToWishlist');
                }
            },
            error: function (err) {
                displayMessage(err, button);
            }
        });
    });
};

/**** commerce payment express checkout changes START and BuyNow **********************/
if (window.resources.preferences.paymentProvider == 'salesforce' || $('button.buy-now').length > 0) {
    var baseUpdateAddToCartEnableDisableOtherElements = baseDetail.methods.updateAddToCartEnableDisableOtherElements;
    /**
     * Enable/disable Buy Now buttons based on product availability
     * @param {boolean} enableOrDisable - true or false
     */
    function updateAddToCartEnableDisableOtherElements(enableOrDisable) {
        baseUpdateAddToCartEnableDisableOtherElements.call(this, enableOrDisable);
        $('.salesforce-buynow-element').attr('disabled', enableOrDisable);
        if ($('button.buy-now').length > 0) {
            $('button.buy-now').attr('disabled', enableOrDisable);
            if(enableOrDisable) {
                $('button.buy-now').addClass('d-none');
            }
        }
    }

    baseDetail.methods.updateAddToCartEnableDisableOtherElements = updateAddToCartEnableDisableOtherElements;
}
/**** commerce payment express checkout changes END **********************/

// Set Default Values for Color attribute
if ($('.select-color-swatch').length) {
    base.updateColorAttributeToFirstOption();
}

var isProductSet = $('.product-wrapper .product-detail').hasClass('product-set-detail');
/* Enable/Disable the Addtocart Button in PDP based on attributes values selected for Product Sets- on pageload / landing */
if (isProductSet) {
    var productSetsSizeDropDowns = $('.product-detail .set-item .attributes .select-size');

    if (productSetsSizeDropDowns.length > 0) {
        var index, addToCartBtn;
        for (var i = 0; i < productSetsSizeDropDowns.length; i++) {
            index = (window.resources.preferences.swatchSizeStyle === 'true') ? ($(productSetsSizeDropDowns[i]).find('span.selected').length === 0) : (productSetsSizeDropDowns[i].options.selectedIndex === 0);
            addToCartBtn = $(productSetsSizeDropDowns[i]).closest('.product-detail').find('button.add-to-cart');
            if (index && addToCartBtn) {
                addToCartBtn[0].setAttribute('disabled', false);
            }
        }
    }
}

/* Enable/Disable the buynow button in PDP based on attributes values selected - on pageload / landing */
if (!isProductSet) {
    var productBuyNowEnabled = $('button.buy-now').attr('data-product-buynow');

    // Checks if Color and Size attributes are present or not
    var hasColorSwatch = $('.select-color-swatch').length;
    var hasSelectSize = $('.select-size').length;
    var hasValue = false;
    var isProductAvailable = $('button.buy-now').attr('data-productavailability');

    if (hasColorSwatch) {
        // Get the elements with class 'select-color-swatch'
        var colorAttributeOptions = $('.select-color-swatch')[0];
        if (colorAttributeOptions.value !== '') {
            hasValue = true;
        }
    }
    if (hasSelectSize) {
        // Get the elements with class 'select-size'
        var sizeAttributeOptions = $('.select-size')[0];
        if (sizeAttributeOptions.value !== '') {
            hasValue = true;
        }
    }

    if (hasValue) {
        // Check if 'productBuyNowEnabled' is present or not and 'buy-now' button exists
        if (productBuyNowEnabled && productBuyNowEnabled !== 'null' && $('button.buy-now').length > 0 && isProductAvailable == 'true') {
            // Enable the 'buy-now' button
            $('button.buy-now').attr('disabled', false);
        } else {
            // Disable the 'buy-now' button
            $('button.buy-now').attr('disabled', true);
        }
    } else if (!hasColorSwatch && !hasSelectSize) {
        // Check if 'productBuyNowEnabled' is present
        if (productBuyNowEnabled && productBuyNowEnabled === 'true' && isProductAvailable == 'true') {
            // Enable the 'buy-now' button
            $('button.buy-now').attr('disabled', false);
        } else {
            // Disable the 'buy-now' button
            $('button.buy-now').attr('disabled', true);
        }
    }
}


/***** Buy Now with commerce payments START *******************************/
baseDetail.buyNow = function () {
    $(document).on('click', 'button.buy-now', function () {
        var pid = $(this).closest('.product-detail').find('.product-id').html();
        var url = $(this).data('preparebasket');
        var $productContainer = $(this).closest('.product-detail');

        var form = {
            pid: pid,
            childProducts: getChildProducts(),
            quantity: base.getQuantitySelected($(this))
        };

        if (!$('.bundle-item').length) {
            form.options = getOptions($productContainer);
        }

        $.spinner().start();
        $.ajax({
            url: url,
            method: 'POST',
            data:form,
            success: function (data) {
                if (data.status == 'success') {
                    window.location.href = data.redirectUrl;
                } else {
                    //displaying popup modal with customer saved details.
                    $('#buynowpoupwindow').html(data);
                    $('#buyNowModal').modal('show');
                }
                $.spinner().stop();
            },
            error: function (data) {
                console.log(data);
                $.spinner().stop();
            }
        });
    });

    //Buy now flow for the registered user
    $('body').on('click', '.buynow-placeorder', function(e) {
        e.preventDefault();
        $.spinner().start();
        $.ajax({
            url: $(this).attr('href'),
            method: 'POST',
            success: function (data) {
                if (data.error) {
                    alert('Your has been placed successfully');
                } else {
                    var redirect = $('<form>')
                    .appendTo(document.body)
                    .attr({
                        method: 'POST',
                        action: data.continueUrl
                    });

                    $('<input>')
                    .appendTo(redirect)
                    .attr({
                        name: 'orderID',
                        value: data.orderID
                    });

                    $('<input>')
                    .appendTo(redirect)
                    .attr({
                        name: 'orderToken',
                        value: data.orderToken
                    });
                    $.spinner().stop();
                    redirect.submit();
                }
            },
            error: function () {
                // enable the placeOrder button here
                $.spinner().stop();
                alert('Your order cannot be processed right now please try after sometime');
            }
        });

    });

    // Below Event will Trigger when User Tries to Buy Now using Stripe
    $('body').on('click', '.buynow-placeorder-stripePayment', function(e) {
        e.stopImmediatePropagation();
        handleStripeCardSubmitOrder();
    })

    // removing the temprory basked created for buynow on click of Close buttton in byunow Modal
    $('body').on('click', '.buynow-close', function(e) {
        e.preventDefault();
        $.spinner().start();
        var url = $('#buyNowModal').attr('data-clearbasket-url');
        if (url) {
            removeTempBasket(url);
        }
    });

    // removing the temprory basked on click of outside of byunow Modal
    $('body').on('hidden.bs.modal', '#buyNowModal', function (e) {
        var url = $('#buyNowModal').attr('data-clearbasket-url');
        if (url) {
            removeTempBasket(url);
        }
    });
    // removing the temprory basked on Page Load
    $(document).ready(function () {
        var url = $('#buyNowModal').attr('data-clearbasket-url');
        if (url) {
            removeTempBasket(url);
        }
    });
};

//Tooltip display if none of the variants are selected and ATC in disabled state
baseDetail.atcTooltip = function () {
    $('.add-to-cart').on('mouseenter focusin', function () {
        if ($(this).is(':disabled')) {
            $(this).closest('.pdp-checkout-button').find('.act-tooltip').removeClass('d-none');
        }
    });

    $('.add-to-cart').on('mouseleave focusout', function () {
        $(this).closest('.pdp-checkout-button').find('.act-tooltip').addClass('d-none');
    });
};

// When BOPIS is enabled this block will execute for PDP page on refresh/reload/landing
if (window.resources.preferences.isStorePickUpEnabled) {
    if ($('.pickupInStore-deliveryOptions').length) {
        if ($('.select-size')[0] && $('.select-size')[0].options != undefined && $('.select-size')[0].options.selectedIndex === 0) {
            $('#delivery-options-home')[0].checked = true;
            $('.cart-and-ipay .add-to-cart').attr('disabled', true);
            $('.pdp-delivery-options-store').attr('disabled', true);
        }

        if ($('#delivery-options-store')[0] && $('#delivery-options-store')[0].checked) {
            $('#delivery-options-home')[0].checked = true;
        }
    }
}

module.exports = baseDetail;
