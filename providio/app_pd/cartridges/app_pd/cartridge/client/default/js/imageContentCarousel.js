// 'use strict';
$(document).ready(function () {
    var $sliderCount = $('.slider-count');
    var $slickElement = $('.carousel-inner');

    $slickElement.on('init reInit afterChange', function (event, slick, currentSlide) {
        var i = (currentSlide || 0) + 1;
        $sliderCount.text(i + '/' + slick.slideCount);
    });

    $slickElement.slick({
        autoplay: false,
        infinite: false,
        speed: 200,
        autoplaySpeed: 200,
        fade: true,
        cssEase: 'ease-in-out',
        arrows: true,
    	prevArrow: $('.text-overlay-arrows .prev-arrow'),
        nextArrow: $('.text-overlay-arrows .next-arrow'),
    });

    $('.fundraising-slider').slick({
        slidesToShow: 1,
        slidesToScroll: 1,
        infinite: true,
        arrows: false,
        dots: true
    });
});
