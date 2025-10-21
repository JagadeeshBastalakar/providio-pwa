'use strict';

$(document).ready(function () {
    $('body').on('pr:event', function (e, info) {
        var data = info.data;
        var callbackFunction = info.callback;

        // push the event
        if (typeof window.pwr !== 'undefined' && callbackFunction) {
            events[callbackFunction](data);
        }
    });

    // PLP reviews
    if ($('.page').data('action') == 'Search-Show') {
        setTimeout(function () {
            $('body').trigger('pr:event', {
                callback: 'showReviews'
            });
        }, 1000);
    }
    
    // Best Seller reviews
    if ($('.page').data('action') == 'Search-BestSellers') {
        setTimeout(function () {
            $('body').trigger('pr:event', {
                callback: 'showBestSellerReviews'
            });
        }, 1000);
    }

    // show reviews on recommendation section
    $('.carousel-inner').each(function () {
        setTimeout(function () {
            $('body').trigger('pr:event', {
                callback: 'showReviews'
            });
        }, 1000);
    });
});

var events = {
    // PLP reviews
    showReviews : function () {
        var prApiKey = document.getElementById('pr_apiKey').value;
        var prMerchantID = document.getElementById('pr_merchantid').value;
        var prMerchantGroupID = document.getElementById('pr_merchantgroupid').value;
        var prLocale = document.getElementById('pr_locale').value;
        var prShowOnPLP = document.getElementById('pr_showonplp').value;
        var prPLPItems = [];

        // get tiles from PLP and prepare the structure for Power reviews category snippet
        var productTiles = $('.product');
        $.each(productTiles, function (i, productTile) {
            var index = (i + 1).toString();
            var categoryIndex = 'category-snippet-' + index;
            $(productTile).find('.category-snippet').attr('id', categoryIndex);
            var pid = $(productTile).attr('data-prpid') ? $(productTile).data('prpid') : $(productTile).data('pid');
            var prPLPObject = {};
            if (prShowOnPLP) {
                prPLPObject.ENABLE_CLIENT_SIDE_STRUCTURED_DATA = false;
                prPLPObject.api_key = prApiKey;
                prPLPObject.locale = prLocale;
                prPLPObject.merchant_group_id = prMerchantGroupID;
                prPLPObject.merchant_id = prMerchantID;
                prPLPObject.page_id = pid;
                prPLPObject.components = {
                    CategorySnippet : 'category-snippet-' + index
                }
                prPLPItems.push(prPLPObject);
            }
        });

        // the below snippet from power reviews and modified accordingly
        window.pwr = window.pwr || function () {
            (pwr.q = pwr.q || []).push(arguments);
        };

        pwr("render", prPLPItems);
    },
    showBestSellerReviews : function () {
        var prApiKey = document.getElementById('pr_apiKey').value;
        var prMerchantID = document.getElementById('pr_merchantid').value;
        var prMerchantGroupID = document.getElementById('pr_merchantgroupid').value;
        var prLocale = document.getElementById('pr_locale').value;
        var prShowOnPLP = document.getElementById('pr_showonplp').value;
        var prPLPItems = [];

        // get tiles from Bestseller page and prepare the structure for Power reviews category snippet
        var productTiles = $('.product-detail');
        $.each(productTiles, function (i, productTile) {
            var index = (i + 1).toString();
            var categoryIndex = 'category-snippet-' + index;
            $(productTile).find('.category-snippet').attr('id', categoryIndex);
            var pid = $(productTile).attr('data-prpid') ? $(productTile).data('prpid') : $(productTile).data('pid');
            var prPLPObject = {};
            if (prShowOnPLP) {
                prPLPObject.ENABLE_CLIENT_SIDE_STRUCTURED_DATA = false;
                prPLPObject.api_key = prApiKey;
                prPLPObject.locale = prLocale;
                prPLPObject.merchant_group_id = prMerchantGroupID;
                prPLPObject.merchant_id = prMerchantID;
                prPLPObject.page_id = pid;
                prPLPObject.components = {
                    CategorySnippet : 'category-snippet-' + index
                }
                prPLPItems.push(prPLPObject);
            }
        });

        // the below snippet from power reviews and modified accordingly
        window.pwr = window.pwr || function () {
            (pwr.q = pwr.q || []).push(arguments);
        };

        pwr("render", prPLPItems);
    }
};