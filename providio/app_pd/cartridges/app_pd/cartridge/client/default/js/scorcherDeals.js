'use strict';

var base = require('base/product/base');

function showAddToCartMsg(response) {
    const messageType = response.error ? 'alert-danger' : 'alert-success';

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

$(document).ready(function() {
    if ($('.noscorcher-deals').length > 0) {
        return;
    }

    var duration;
    var currentTime;
    var endTime;
    var preLoadSeconds;
    var nextScorcherEl;
    var intervalID;
    var remainingTime;
    var noMoreScorchers = false;

    var urlGetNext = $(".scorcher-refresh-url").val();
    var urlGetMeta = $(".scorcher-get-meta").val();

    initAddToCartButton();

    loadMetaData().then(() => {
        initScorcher();
        startScorcherRotation();
    });

    function loadMetaData(){
        return new Promise((resolve, reject) => {
            $.ajax({
                url: urlGetMeta,
                method: 'GET',
                startTime: Date.now(),
                success: function (data) {
                    //Calculate the difference in milliseconds.
                    var delay = (Date.now() - this.startTime)/2;
                    currentTime = new Date(data.meta.serverTime).getTime() + delay;
                    duration = data.meta.duration;
                    preLoadSeconds = data.meta.preLoadSeconds;
                    resolve('success');
                },
                error: function () {
                    reject('failed');
                }
            });
        });
    }

    function initScorcher() {
        endTime = $('.scorcher-deals__timer').attr("data-endtime");
        endTime = new Date(endTime).getTime();
        remainingTime = Math.round((endTime - currentTime) / 1000);
        var currentPercentage = Math.round((remainingTime / duration) * 100);
        var $el = $(".scorcher-deals__progress-bar");
        var el = $el.get(0);

        el.style.animation = 'none';
        el.offsetHeight; /* trigger reflow */
        el.style.animation = null;
        el.style.width = currentPercentage;
        $el.css({"width": '0%',"transition": remainingTime + 's linear'});
    }

    function updateCountDownTimer (currentTime) {
            var distance = endTime - currentTime;
            var minutes = Math.floor(distance / (1000 * 60));
            var seconds = Math.floor((distance % (1000 * 60)) / 1000);
            $('.hide-timer').show();
            $('.scorcher-deals .minutesNumber').html(minutes);
            $('.scorcher-deals .secondsNumber').html(seconds);
    }

    function startScorcherRotation () {
        preloadNextScorcherDeal();

        intervalID = setInterval(() => {
            currentTime += 1000;
            remainingTime = Math.round((endTime - currentTime)/1000);
            if (remainingTime <= 0) {
                if (noMoreScorchers) {
                    $('.scorcher-deals').replaceWith(nextScorcherEl);
                    return;
                }

                showNextScorcherDeal();
                preloadNextScorcherDeal();
            }
            updateCountDownTimer(currentTime);

        }, 1000);
    }

    function preloadNextScorcherDeal() {
        $.ajax({
            url: urlGetNext,
            method: 'GET',
            success: function (html) {
                nextScorcherEl = html;
            },
            error: function (response) {
                nextScorcherEl = response.responseText;
                noMoreScorchers = true;
            }
        });
    }

    function showNextScorcherDeal () {
        $('.scorcher-deals').replaceWith(nextScorcherEl);
        initScorcher();
    }

    function initAddToCartButton() {
        var addToCartUrl = $('.scorcher-deals .add-to-cart-url').val();
        $(document).on('click', '.scorcher-deals__button', function () {
            var pid = $('.scorcher-deals__button').data('pid');
            var quantity =$('.scorcher-deals__quantity').val();
            if(!quantity){
                quantity= $('.quantity-select').val();
            }
            var form = {
                pid: pid,
                quantity: quantity
            }
            if (addToCartUrl) {
                $.ajax({
                    url: addToCartUrl,
                    method: 'POST',
                    data: form,
                    success: function (data) {
                        showAddToCartMsg(data);

                        if (data && $.isNumeric(data.quantityTotal)) {
                            $('.minicart .minicart-quantity').text(data.quantityTotal);
                            $('.minicart .minicart-link').attr({
                                'aria-label': data.minicartCountOfItems,
                                title: data.minicartCountOfItems
                            });
                        }
                        base.miniCartReportingUrl(data.reportingURL);
                    }
                });
            }
        });
    }
})
