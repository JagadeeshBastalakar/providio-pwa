'use strict';

/**
 * will retrieve the pid's from the search bar and pass it to the controller.
 * Appending the div with the product and inventory details.
 */
$(document).ready(function () {
    $('body').on('click', '.lookpdata .lookupSubmit', function () {
        var searchUrl = $('#lookupsearch').data('url');
        var dataStored = $('#lookupsearch').val();
        var fetchVariations = $('#lookupsearchBox').is(':checked');
        if (dataStored != "") {
            $.ajax({
                url: searchUrl,
                method: 'GET',
                data: {
                    dataStored: dataStored,
                    fetchVariations: fetchVariations
                },
                success: function (data) {
                    $('.searchTemplate').empty().append(data);
                    $.spinner().stop();
                },
                error: function () {
                    $.spinner().stop();
                }
            });
        } else {
            $('.searchTemplate').empty().text(window.resources.properties.noproductddata);
        }        
    });
});
