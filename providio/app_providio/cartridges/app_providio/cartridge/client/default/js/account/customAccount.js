'use strict';

require('../thirdParty/inputmask');

function handlePhoneMask() {
    // mask phone number field
    var disableMasking = $('input[type=tel]').attr('data-disableMasking');

    // *handle-multicountries - remove mask as ph format changes for differnt country
    if (disableMasking == 'true' || $('select[name$="_country"]:visible').val() !== 'US') {
        $('input[type=tel]').inputmask("remove");
    } else {
        $('input[type=tel]').inputmask('(999)-999-9999');
    }
}

module.exports = {

    profilePhoneNumber: function () {
        // to add Phone format
        handlePhoneMask();
        $('select[name$="_country"]').on('change', function () {
            handlePhoneMask();
        });
    },

    defaultCountrySelect: function () {
        if (window.Countries != undefined) {
            var defaultCountry = window.Countries.defaultCountry;
            var selectEle = $('.newaddress-form #country');
            $.each(selectEle.find('option'), function (index, optionElement) {
                if (optionElement.id == defaultCountry) {
                    $(optionElement).prop('selected', true);
                    $(optionElement).trigger('change');
                    return;
                }
            });
        }
    },

    /**
     * via self-service My Account portal (Delete My Data option in My Account page)
     */
    deleteMyData: function () {
        $('.delete-data').on('click', function () {
            var deleteMyDataModal = $('#deleteMyDataModal');
            deleteMyDataModal.modal('show');
        });

        $('body').on('click', '.delete-my-data-btn-block .cancel', function (e) {
            var deleteMyDataModal = $('#deleteMyDataModal');
            deleteMyDataModal.modal('hide');
        });

        /**
        * To delete user account
        * @param {Object} data - JSON data
        */
        $('form.deleteMyData').submit(function (e) {
            e.preventDefault();
            var url = $('.delete-my-data-btn').data('href');
            var deleteMyData = $('#delete-submit').val(true);
            var deleteMyDataVal = deleteMyData.val();
            $.spinner().start();
            $.ajax({
                url: url,
                method: 'GET',
                dataType: 'json',
                data: { deleteMyData: deleteMyDataVal },
                success: function (data) {
                    if (!data.success) {
                        return;
                    } else {
                        if ($('.delete-data-message').length === 0) {
                            $('body').append('<div class="delete-data-message "></div>');
                        }
                        $('.delete-data-message').append('<div class="delete-data-message-alert alert-success text-center">' + window.resources.properties.deleteDataMessage + '</div>');
                        setTimeout(function () {
                            $('.delete-data-message').remove();
                        }, 2000);
                        window.location.href = data.redirectUrl;
                    }
                },

                error: function (err) {
                    $.spinner().stop();
                }
            });
            $.spinner().stop();
            // Finally, hide the modal
            var deleteMyDataModal = $('#deleteMyDataModal');
            deleteMyDataModal.modal('hide');
        });
    }

};
