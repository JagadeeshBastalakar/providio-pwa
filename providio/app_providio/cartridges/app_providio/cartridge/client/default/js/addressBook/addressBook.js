'use strict';

var formValidation = require('base/components/formValidation');
var base = require('base/addressBook/addressBook');

/**
 * function to save the address from account.
 * Pasing 'N/A' for empty zipcode and state fields.
 */
function submitAddress() {
    $('form.address-form').submit(function (e) {
        var location = window.location;
        var $form = $(this);
        e.preventDefault();

        // Update state field value as "NA" if country selected without states at myaccount section.
        if ($('#state option').length <= 1 && $('#state option').val() == ' ') {
            $('#state option').val('N/A');
            $('#state option').text('N/A');
            $('#state').val('N/A').change();
        }
        // Update postal field value as "NA" if country selected without postal at myaccount section.
        if ($('#zipCode').val() == '') {
            $('#zipCode').val('N/A');
        }

        var url = $form.attr('action');
        $form.spinner().start();
        $('form.address-form').trigger('address:submit', e);
        $.ajax({
            url: url,
            type: 'post',
            dataType: 'json',
            data: $form.serialize(),
            success: function (data) {
                $form.spinner().stop();
                if (!data.success) {
                    formValidation($form, data);
                } else {
                    location.href = data.redirectUrl;
                }
            },
            error: function (err) {
                if (err.responseJSON.redirectUrl) {
                    window.location.href = err.responseJSON.redirectUrl;
                }
                $form.spinner().stop();
            }
        });
        return false;
    });
}

var exportBaseProperties = $.extend({}, base, {
    submitAddress: submitAddress,
    removeAddress: base.removeAddress()
});

module.exports = exportBaseProperties;
