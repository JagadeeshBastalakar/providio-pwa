
jQuery(document).ready(function ($) {
    main($);
    $('body').css('display', 'block');

    var envtype = $('#add-exemption-zone-btn').data("envtype");
    if(envtype === 'Production'){
        $('head').append('<script class="gencert_prod" type="text/javascript" src="https://app.certcapture.com/gencert2/js"></script>');
        $('head').find('.gencert_sbx').remove();
        var GenCert = "https://app.certcapture.com/gencert2/js";

    }else{
        $('head').append('<script class="gencert_sbx" type="text/javascript" src="https://sbx.certcapture.com/gencert2/js"></script>');
        $('head').find('.gencert_prod').remove();
        var GenCert = "https://sbx.certcapture.com/gencert2/js";
    }
});

function main($) {
    $.LoadingOverlaySetup({
        background: 'rgba(255, 255, 255, 0.8)',
        image: $('#main-pane').data('img'),
        minSize: 10,
        maxSize: 80,
        imageAnimation: ''
    });
    initialiseTable($);
    initTooltips($);
    initEvents($);
}

function initTooltips($) {
    $('#main-area').tooltip();
}

var table = null;
var certidselected = null;
function initialiseTable($) {
    // var events = $('#events');
    table = $('#customer-details-table').DataTable({
        ordering: false,
        columnDefs: [
            {
                orderable: false,
                className: 'select-checkbox',
                targets: 0
            }
        ],
        select: {
            style: 'os'
        }
    });

    table
        .on('select', function (e, dt, _type, indexes) {
            var rowData = table.rows(indexes).data().toArray();

            $('#view-btn').removeClass('disabled');
            $('#invalidate-btn').removeClass('disabled');
            $('#edit-btn').removeClass('disabled');

            var certificateId = $(rowData[0][0]).val().toString().trim();
            certidselected = certificateId;

            $('#view-btn').data('certid', certificateId);
            $('#invalidate-btn').data('certid', certificateId);
            $('#edit-btn').data('certid', certificateId);
        })
        .on('deselect', function (_e, _dt, _type, indexes) {
            var rowData = table.rows(indexes).data().toArray();

            $('#view-btn').addClass('disabled');
            $('#invalidate-btn').addClass('disabled');
            $('#edit-btn').addClass('disabled');

            $('#view-btn').data('certid', '');
            $('#invalidate-btn').data('certid', '');
            $('#edit-btn').data('certid', '');
        });

    table.on('user-select', function (e, dt, type, cell, originalEvent) {
        if ($(originalEvent.target.parentElement).hasClass('deactivated')) {
            e.preventDefault();
        }
    });
}

function initEvents($) {

    $('#main-area').on('click', '#view-btn', function (e) {
        e.preventDefault();
        var $viewBtn = $(this);
        if ($viewBtn.hasClass('disabled')) {
            return;
        }

        var profileUuid = $('#module-title').data('profileuuid') || '';
        var email = $('#module-title').data('email') || '';
        var certificateId = certidselected;

        if (!certificateId) {
            $viewBtn.notify('Certificate ID not found or is invalid.', 'error', {
                position: 'left top'
            });
            return;
        }
        var url = $viewBtn.data('url');
        url += '?certificateId=' + certificateId;

        var viewformData = {
            profileUuid,
            certificateId,
            email
        };
        $('body').LoadingOverlay('show');

        // Promise

        var resolved = function (data) {
            $('#dummy-div').html(data);
            var $viewDialog = $('#dummy-div').dialog({
                title: 'View Certificate Details',
                resizable: false,
                draggable: false,
                top: '0',
                height: 600,
                width: 550,
                modal: true,
                buttons: [
                    {
                        text: 'Close',
                        class: 'dialog-close-btn',
                        click: function () {
                            $(this).dialog('close');
                            if (!!$('#main-area').data('pagerefresh')) {
                                window.location.href = window.location.href;
                            }
                        }
                    }
                ],
                open: function () {
                    if ($('[type="date"]').prop('type') != 'date') {
                        $('[type="date"]').datepicker();
                    }
                    $('#view-cert-form-div').tooltip();

                    // Edit details
                    $('#view-cert-form-div').on('click', '#edit-details-btn', function (e) {
                        e.preventDefault();
                        var $certDetailsDiv = $(this).closest('div.cert-details-div');
                        var editableFields = $certDetailsDiv.find('.editable-field');
                        if ($(this).val() == 'Edit') {
                            for (var i = 0; i < editableFields.length; i++) {
                                var $field = $(editableFields[i]);
                                $field.removeAttr('disabled');
                            }

                            $('#document-details').show();

                            $(this).val('Cancel');
                        } else {
                            for (var i = 0; i < editableFields.length; i++) {
                                var $field = $(editableFields[i]);
                                $field.attr('disabled', 'disabled');
                            }
                            $('#document-details').show();
                            $(this).val('Edit');
                        }
                    });

                    // Save details
                    $('#view-cert-form-div').on('click', '#save-details-btn', function (e) {
                        e.preventDefault();
                        var $saveBtn = $(this);
                        var url = $saveBtn.data('url');

                        var profileUuid = $('#module-title').data('profileuuid') || '';

                        var $requiredInputFields = $('#view-cert-div-form').find('input.required');
                        if ($requiredInputFields.length) {
                            for (var i = 0; i < $requiredInputFields.length; i++) {
                                var inputField = $requiredInputFields[i];

                                if (!$(inputField).val().trim()) {
                                    $(inputField).css('border', '1px solid red');
                                    $(inputField).notify('This field is required', 'error', {
                                        position: 'left top'
                                    });
                                    return;
                                } else if (!$('#update-exemptionReason').val()) {
                                    $('#update-exemptionReason').css('border', '1px solid red');
                                    $('#update-exemptionReason').notify('This field is required', 'error', {
                                        position: 'left top'
                                    });
                                    return;
                                } else {
                                    $(inputField).css('border', '1px solid #ccc');
                                    $('#update-exemptionReason').css('border', '1px solid #ccc');
                                }
                            }
                        }

                        // var customerCode = $('#create-cert-div-form').data('customercode') || '';
                        var signedDate = $('#update-signedDate').val() || '';
                        var expirationDate = $('#update-expirationDate').val() || '';
                        var exemptionReason = $('#update-exemptionReason').val() || '';
                        var exposureZone = $('#update-exposureZone').val() || '';

                        var formData = {
                            certificateId,
                            profileUuid,
                            signedDate,
                            expirationDate,
                            exemptionReason,
                            exposureZone
                        };

                        var resolved = function (data) {
                            if (!!data.success) {
                                $('.dialog-close-btn').notify('Certificate details updated successfully.', 'success', {
                                    position: 'left center'
                                });

                                $('#main-area').data('pagerefresh', true);

                                var $certDetailsDiv = $saveBtn.closest('div.cert-details-div');
                                var editableFields = $certDetailsDiv.find('.editable-field');

                                for (var i = 0; i < editableFields.length; i++) {
                                    var $field = $(editableFields[i]);
                                    $field.attr('disabled', 'disabled');
                                }
                                $('#document-details').show();
                                $('#edit-details-btn').val('Edit');
                            }
                        };

                        var rejected = function (error) {
                            $('.dialog-close-btn').notify((error.message || 'Certificate details could not be updated at this moment') + '. Please try again later.', 'error', {
                                position: 'left center'
                            });
                        };

                        $('.ui-dialog').LoadingOverlay('show');
                        var promise = new Promise(function (_resolve, _reject) {
                            $.ajax({
                                method: 'POST',
                                url: url,
                                data: formData
                            }).done(function (result) {
                                $('.ui-dialog').LoadingOverlay('hide');
                                if (!result.success) {
                                    rejected(result);
                                } else {
                                    resolved(result);
                                }
                            });
                        });
                    });

                }
            });
        };

        var rejected = function (err) {
            $viewBtn.notify(err.message || 'Problem fetching certificate details. Please check logs for error details.', 'error', {
                position: 'left top'
            });
        };

        var promise = new Promise(function (_resolve, _reject) {
            $.ajax({
                method: 'GET',
                url: url,
                data: viewformData
            }).done(function (result) {
                $('body').LoadingOverlay('hide');
                if (!!result.error) {
                    rejected(result);
                } else {
                    resolved(result);
                }
            });
        });
    });

    $('#main-area').on('click', '#invalidate-btn', function (e) {
        e.preventDefault();
        if ($(this).hasClass('disabled')) {
            return;
        }
        var url = $(this).data('url');

        $('#dummy-div').html('<p><span class="ui-icon ui-icon-alert" style="float:left; margin:2px 7px 50px 0;"></span>This action can not be undone. Proceed?</p> ');
        $('#dummy-div').dialog({
            title: 'Reset Confirmation',
            resizable: false,
            draggable: false,
            top: '0',
            height: 'auto',
            width: 360,
            modal: true,
            buttons: {
                Proceed: function () {
                    var profileUuid = $('#module-title').data('profileuuid') || '';
                    var unlinkPreference = false;
                    var certificateId = certidselected;

                    var formData = {
                        profileUuid,
                        unlinkPreference,
                        certificateId
                    };

                    $('body').LoadingOverlay('show');
                    var done = function (data) {
                        var msg = '';
                        var variant = 'warning';
                        if (!!data.success) {
                            variant = 'success';
                            msg = 'Certificate has been unlinked from this customer.';
                            var $row = $('#customer-details-table').find('tr.selected');

                            table.row('tr.selected').deselect();

                            $row.addClass('deactivated');

                            $row.css({
                                color: '#a2a2a2',
                                cursor: 'not-allowed',
                                'font-weight': 'lighter',
                                'text-decoration': 'line-through'
                            });

                            // $row.find('td.select-checkbox').remove();
                        } else {
                            variant = 'error';
                            msg = (data.message || 'Could not invalidate the certificate.') + ' Please try again later.';
                        }

                        $('#invalidate-btn').notify(msg, variant, {
                            position: 'left top'
                        });
                    };

                    var promise = new Promise(function (_resolve, _reject) {
                        $.ajax({
                            method: 'POST',
                            url: url,
                            data: formData
                        }).done(function (result) {
                            $('body').LoadingOverlay('hide');
                            done(result);
                        });
                    });

                    $(this).dialog('close');
                    $('#dummy-div').dialog('destroy');
                },
                Cancel: function () {
                    $(this).dialog('close');
                    $('#dummy-div').dialog('destroy');
                }
            },
            open: function () {
                $('.ui-dialog').tooltip();
            }
        });
    });

    $("select.gencert-exposureZone").change (function () {  
        var tknparam = $('#add-exemption-zone-btn').data("tkn");
        // Fetching ship zone
        var selectedCountry = $(this).children("option:selected").val();
        /** Initialising GenCert with required parameters. For optional parameters and callback functions, please refer documentation. */
        GenCert.init(
                document.getElementById("form_container"), 
                {
                    token: tknparam,
                    ship_zone: selectedCountry,
                    
                    /** Optional GenCert parameters. */
        
                    debug: false,
                    show_cert_ids: true,
                    show_files: true,
                    preview:false,
                }
        );
        GenCert.show();
    });  

    
}

