jQuery(document).ready(function ($) {
    main($);
    $('body').css('display', 'block');
});

function main($) {
    initialiseTable($);
    initEvents($);
}

function initEvents($) {}

function initialiseTable($) {
    // var events = $('#events');
    var table = $('#invites-table').DataTable({
        ordering: false,
        select: {
            style: 'os'
        }
    });
}
