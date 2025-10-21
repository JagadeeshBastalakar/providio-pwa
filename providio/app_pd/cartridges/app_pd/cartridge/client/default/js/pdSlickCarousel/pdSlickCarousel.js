'use strict';

module.exports = function () {
	$('.pd-slick-carousel').each(function () {
		var noOfSlides = $(this).closest('.multi-image-container').attr('no-of-slides');
	    $(this).slick({
		  infinite: true,
	  	  slidesToShow: noOfSlides,
	  	  slidesToScroll: 1,
	  	  arrows: true,
	  	  responsive: [
		    {
		      breakpoint: 414,
		      settings: {
		    	  slidesToShow: 1,
				  arrows: false
		      }
		    },
		    {
		      breakpoint: 768,
		      settings: {
		    	  slidesToShow: 2,
				  arrows: false
		      }
		    },
		    {
		      breakpoint: 1024,
		      settings: {
		    	  slidesToShow: 3,
				  arrows: false
		      }
		    }
		  ]
	  	});
	});
};