// gpayProductDetail.js

'use strict';

var base = require('base/product/base');

function getOptions($productContainer) {
    var options = $productContainer
        .find('.product-option')
        .map(function () {
            var $elOption = $('button.gpay-button').find('.options-select');
            var urlValue = $elOption.val();
            var selectedValueId = $elOption.find('option[value="' + urlValue + '"]')
                .data('value-id');
            return {
                optionId: $('button.gpay-button').data('option-id'),
                selectedValueId: selectedValueId
            };
        }).toArray();

    return JSON.stringify(options);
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

function getQuantitySelected($el) {
    return getQuantitySelector($el).val();
}

function getQuantitySelector($el) {
    var quantitySelected;
    if ($el && $('.set-items').length) {
        quantitySelected = $($el).closest('.product-detail').find('.quantity-select');
    } else if ($el && $('.product-bundle').length) {
        var quantitySelectedModal = $($el).closest('.modal-footer').find('.quantity-select');
        var quantitySelectedPDP = $($el).closest('.bundle-footer').find('.quantity-select');
        if (quantitySelectedModal.val() === undefined) {
            quantitySelected = quantitySelectedPDP;
        } else {
            quantitySelected = quantitySelectedModal;
        }
    } else {
        quantitySelected = $('.quantity-select');
    }
    return quantitySelected;
}

function addToCart(isGpaybtnClickedinPDP, gpayBtnContainer) {
    var pid;
    var pidsObj;
    var result = {
        error: true
    };

    if (isGpaybtnClickedinPDP) {
        // indicates to select size first on click of GPay Btn.
        if ($('.select-size').find(':selected').data('attr-value') == 'select') {
            $('.select-size-block').addClass('active');
            if (!$('.quick-view-dialog').length) {
                $('html, body').animate({
                    scrollTop: $('.select-size-block').offset().top - 400
                }, 1000);
            }
            $.spinner().stop();
            return result;
        }

        // get Product pid, quantity and options on click of GPay Btn on PDP or QuickView.
        if ($('.set-items').length && gpayBtnContainer.hasClass('add-to-cart-global')) {
            var setPids = [];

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

        pid = base.getPidValue(gpayBtnContainer);

        var form = {
            pid: pid,
            pidsObj: pidsObj,
            childProducts: getChildProducts(),
            quantity: getQuantitySelected(gpayBtnContainer)
        };

        $.ajax({
            url: $('.googlepay-request-product').data('clearbasketurl'),
            type: 'post',
            dataType: 'json',
            data: form,
            async: false,
            success: function (responseData) {
                try {
                    result.pdpOrderData = responseData.googleOrderInfo;
                    result.addProductsToCartURL = responseData.addProductsToCartURL;
                    result.error = responseData.error;
                    result.msg = responseData.msg;
                } catch (e) {
                    console.log('unable to open GPay payment sheet.' + e);
                }
            },
            error: function (err) {
                console.log('unable to add the product to cart.');
            }
        });
    }
    return result;
}

// This function executes when Gpay Payment sheet canceled from PDP or QuickView.
function addProductsBackToCart(addProductsToCartURL) {
    if (addProductsToCartURL) {
        $.ajax({
            url: addProductsToCartURL,
            method: 'post',
            async: false,
            success: function (response) {},
            error: function () {
                console.log('error occured while retriving products back to cart');
            }
        });
    }
}

module.exports = {
    addToCart: addToCart,
    addProductsBackToCart: addProductsBackToCart
};
