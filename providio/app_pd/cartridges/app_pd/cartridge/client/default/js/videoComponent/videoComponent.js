'use strict';

module.exports = function () {
    var $videoSrc;
    var $videoId;
    var $modalId;

     $('.modal').on('shown.bs.modal', function() {
        $modalId = $(document).find('.modal.fade.show').attr('id');
        $videoId = $('#'+$modalId).find('.embed-responsive-item ').attr('id');
        $videoSrc = $('#'+$videoId).attr('src');
      });
    
   $('body').on('click', '.close', function() {
        console.log("in close function");
        console.log($('#'+$videoId).attr('src'))
    });
};
