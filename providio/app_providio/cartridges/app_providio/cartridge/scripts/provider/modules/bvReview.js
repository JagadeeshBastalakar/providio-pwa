'use strict';

var reviewProvider = require('../reviewProvider');
var reviewProvider = reviewProvider.extend({
    /**
     * Initialize a ReviewProvider instance and adds special ReviewProvider properties
     *
     * @constructs ReviewProvider
     *
     */
    init: function () {
        var options = {
            provider: 'BV Reviews',
            type: require('*/cartridge/scripts/config/providerTypeConstants').TYPE_REVIEWSERVICE
        };
        this._super(options);
    },

    getBvAddScout: function () {
        var BVHelper = require('*/cartridge/scripts/lib/libBazaarvoice').getBazaarVoiceHelper();
        var Site = require('dw/system/Site').getCurrent();

        var ratingPref = Site.getCustomPreferenceValue('bvEnableInlineRatings_C2013');
        var quickviewPref = Site.current.getCustomPreferenceValue('bvQuickViewRatingsType_C2013');
        var addScout = false;
        var bvScout = '';
        if ((ratingPref && ratingPref.value && ratingPref.value.equals('hosted')) || (quickviewPref && quickviewPref.value && quickviewPref.value.equals('pdpsummary'))) {
            addScout = true;
        }

        if (addScout) {
            bvScout = BVHelper.getBvLoaderUrl();

        }
        return bvScout;
    },

    getBvTileDisplay: function (viewData) {
        var Site = require('dw/system/Site').getCurrent();
        var URLUtils = require('dw/web/URLUtils');
        var bvConstants = require('*/cartridge/scripts/lib/libConstants').getConstants();
        var BVHelper = require('*/cartridge/scripts/lib/libBazaarvoice').getBazaarVoiceHelper();
        var ratingPref = Site.current.getCustomPreferenceValue('bvEnableInlineRatings_C2013');
        var ProductMgr = require('dw/catalog/ProductMgr');

        var apiProduct = ProductMgr.getProduct(viewData.product.id);
        var pid = (apiProduct.variant && !bvConstants.UseVariantID) ? apiProduct.variationModel.master.ID : apiProduct.ID;
        pid = BVHelper.replaceIllegalCharacters(pid);

        viewData.bvDisplay = {
            bvPid: pid,
            bvScout: BVHelper.getBvLoaderUrl(),
            rating: {
                enabled: false,
                type: 'none'
            }
        };

        if (ratingPref && ratingPref.value && ratingPref.value.equals('native')) {
            var masterProduct = (apiProduct.variant) ? apiProduct.variationModel.master : apiProduct;
            var bvAvgRating = masterProduct.custom.bvAverageRating;
            var bvRatingRange = masterProduct.custom.bvRatingRange;
            var bvReviewCount = masterProduct.custom.bvReviewCount;
            var bvAvgRatingNum = Number(bvAvgRating);
            var bvRatingRangeNum = Number(bvRatingRange);
            var bvReviewCountNum = Number(bvReviewCount);

            var starsFile = null;
            if (isFinite(bvAvgRatingNum) && bvAvgRating && isFinite(bvRatingRangeNum) && bvRatingRange && isFinite(bvReviewCountNum) && bvReviewCount) {
                starsFile = 'rating-' + bvAvgRatingNum.toFixed(1).toString().replace('.', '_') + '.gif';
            } else {
                starsFile = 'rating-0_0.gif';
            }

            viewData.bvDisplay.rating = {
                enabled: true,
                type: 'native',
                rating: bvAvgRatingNum.toFixed(1),
                range: bvRatingRangeNum.toFixed(0),
                count: bvReviewCountNum.toFixed(0),
                stars: URLUtils.absStatic('/images/stars/' + starsFile).toString()
            };
        } else if (ratingPref && ratingPref.value && ratingPref.value.equals('hosted')) {
            viewData.bvDisplay.rating = {
                enabled: true,
                type: 'hosted'
            };
        }
        return viewData;
    },

    /**
     * Returns RR and Questions from BV
     * @param {Object} viewData - request parameters
     * @param {Object} res - json response from BV
     */

    appendData: function (viewData) {
        var ProductMgr = require('dw/catalog/ProductMgr');
        var BV_SEO = require('*/cartridge/scripts/lib/libCloudSEO.js');
        var bvConstants = require('*/cartridge/scripts/lib/libConstants').getConstants();
        var BVHelper = require('*/cartridge/scripts/lib/libBazaarvoice').getBazaarVoiceHelper();

        if (BVHelper.isRREnabled() || BVHelper.isQAEnabled()) {

            viewData.bvScout = BVHelper.getBvLoaderUrl();

            var apiProduct = ProductMgr.getProduct(viewData.product.id);
            var pid = (apiProduct.variant && !bvConstants.UseVariantID) ? apiProduct.variationModel.master.ID : apiProduct.ID;
            pid = BVHelper.replaceIllegalCharacters(pid);

            var seoData = BV_SEO.getBVSEO({
                product_id: pid
            });
            var seoReviews = seoData.reviews();
            var seoQuestions = seoData.questions();

            viewData.bvDisplay = {
                rr: {
                    enabled: BVHelper.isRREnabled(),
                    seo: {
                        aggregateRating: seoReviews.getAggregateRating(),
                        reviews: seoReviews.getReviews(),
                        content: seoReviews.getContent()
                    }
                },
                qa: {
                    enabled: BVHelper.isQAEnabled(),
                    seo: {
                        content: seoQuestions.getContent()
                    }
                },
                bvPid: pid,
                showSummary: true
            };
            return viewData;
        }
    },

    appendBVQuickViewData: function (viewData) {
        var Site = require('dw/system/Site').getCurrent();
        var URLUtils = require('dw/web/URLUtils');
        var ProductMgr = require('dw/catalog/ProductMgr');
        var ratingPref = Site.current.getCustomPreferenceValue('bvEnableInlineRatings_C2013');
        var quickviewPref = Site.current.getCustomPreferenceValue('bvQuickViewRatingsType_C2013');
        var bvConstants = require('*/cartridge/scripts/lib/libConstants').getConstants();
        var BVHelper = require('*/cartridge/scripts/lib/libBazaarvoice').getBazaarVoiceHelper();

        if (quickviewPref && quickviewPref.value && !quickviewPref.value.equals('none')) {


            var apiProduct = ProductMgr.getProduct(viewData.product.id);
            var pid = (apiProduct.variant && !bvConstants.UseVariantID) ? apiProduct.variationModel.master.ID : apiProduct.ID;
            pid = BVHelper.replaceIllegalCharacters(pid);

            viewData.bvDisplay = {
                bvPid: pid,
                qvType: quickviewPref.value
            };

            if (quickviewPref.value.equals('inlineratings')) {
                if (ratingPref && ratingPref.value && ratingPref.value.equals('native')) {
                    var masterProduct = (apiProduct.variant) ? apiProduct.variationModel.master : apiProduct;
                    var bvAvgRating = masterProduct.custom.bvAverageRating;
                    var bvRatingRange = masterProduct.custom.bvRatingRange;
                    var bvReviewCount = masterProduct.custom.bvReviewCount;
                    var bvAvgRatingNum = Number(bvAvgRating);
                    var bvRatingRangeNum = Number(bvRatingRange);
                    var bvReviewCountNum = Number(bvReviewCount);

                    var starsFile = null;
                    if (isFinite(bvAvgRatingNum) && bvAvgRating && isFinite(bvRatingRangeNum) && bvRatingRange && isFinite(bvReviewCountNum) && bvReviewCount) {
                        starsFile = 'rating-' + bvAvgRatingNum.toFixed(1).toString().replace('.', '_') + '.gif';
                    } else {
                        starsFile = 'rating-0_0.gif';
                    }

                    viewData.bvDisplay.rating = {
                        enabled: true,
                        type: 'native',
                        rating: bvAvgRatingNum.toFixed(1),
                        range: bvRatingRangeNum.toFixed(0),
                        count: bvReviewCountNum.toFixed(0),
                        stars: URLUtils.absStatic('/images/stars/' + starsFile).toString()
                    };
                } else if (ratingPref && ratingPref.value && ratingPref.value.equals('hosted')) {
                    viewData.bvDisplay.rating = {
                        enabled: true,
                        type: 'hosted'
                    };
                } else {
                    viewData.bvDisplay.rating = {
                        enabled: false,
                        type: 'none'
                    };
                }
            } else if (quickviewPref.value.equals('pdpsummary')) {
                viewData.bvDisplay.rr = {
                    enabled: BVHelper.isRREnabled()
                };
                viewData.bvDisplay.showSummary = true;
            }

            return viewData;
        }
    }
});

module.exports = reviewProvider;
