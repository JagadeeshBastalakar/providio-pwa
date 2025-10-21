jQuery(document).ready(function ($) {
    main($);
    $('body').css('display', 'block');
    
    var envtype = $('#main-area').data("envtype");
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
    /** Click handler for invite button */
    $('#main-area').on('click', '#invite-btn', function (e) {
        e.preventDefault();

        var email = $('#module-title').data('email') || '';
        var profileUuid = $('#module-title').data('profileuuid') || '';

        var url = $(this).data('url');
        url += '?email=' + email + '&profileUuid=' + profileUuid;

        var resolved = function (data) {
            $('#dummy-div').html(data);
            $('#dummy-div').dialog({
                title: 'Avalara CertExpress Invite',
                resizable: false,
                draggable: false,
                top: '0',
                height: 250,
                width: 500,
                modal: true,
                buttons: [
                    {
                        text: 'Send',
                        class: 'dialog-send-btn',
                        click: function () {
                            var postUrl = $('#invite-form').data('url');
                            email = $('#invite-email').val();
                            var customerCode = $('#invite-form').data('customercode') || '';

                            const re = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

                            if (!email || !re.test(String(email).toLowerCase())) {
                                $('#invite-email').css('border', '1px solid red').effect('shake');
                                return;
                            }
                            // Post request
                            certExpressInvite($, $(this), postUrl, email, customerCode);
                        }
                    },
                    {
                        text: 'Cancel',
                        class: 'dialog-cancel-btn',
                        click: function () {
                            $(this).dialog('close');
                            $('#dummy-div').dialog('destroy');
                        }
                    }
                ]
            });
        };

        var rejected = function (err) {
            $('#invite-btn').notify(err.message || 'Problem processing this request. Please check logs for details.', 'error', {
                position: 'left top'
            });
        };

        $('.ui-dialog').LoadingOverlay('show');
        var promise = new Promise(function (_resolve, _reject) {
            $.ajax({
                method: 'GET',
                url: url
            }).done(function (result) {
                $('.ui-dialog').LoadingOverlay('hide');
                if (!!result.error) {
                    rejected(result);
                } else {
                    resolved(result);
                }
            });
        });
    });

    /** Update customer details click */
    $('#main-area').on('click', '#update-details-btn', function (e) {
        e.preventDefault();

        var $updateDetailsBtn = $(this);

        var email = $('#module-title').data('email') || '';
        var profileUuid = $('#module-title').data('profileuuid') || '';

        var url = $updateDetailsBtn.data('url');
        url += '?email=' + email + '&profileUuid=' + profileUuid;

        var resolved = function (data) {
            $('#dummy-div').html(data);
            var $updateDialog = $('#dummy-div').dialog({
                title: 'Update Customer Details',
                resizable: false,
                draggable: false,
                top: '0',
                height: 600,
                width: 550,
                modal: true,
                buttons: [
                    {
                        text: 'Update',
                        class: 'dialog-update-btn',
                        click: function () {
                            var postUrl = $('#update-customer-details-form').data('url');
                            email = $('#update-email').val();
                            var customerCode = $('#update-customer-details-form').data('customercode') || '';

                            const re = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

                            if (!email || !re.test(String(email).toLowerCase())) {
                                $('#update-email').css('border', '1px solid red');
                                $('#update-email').notify('Invalid Email ID', 'error', {
                                    position: 'left top'
                                });
                                return;
                            } else {
                                var $requiredInputFields = $('#update-customer-details-form').find('input.required');
                                if ($requiredInputFields.length) {
                                    for (var i = 0; i < $requiredInputFields.length; i++) {
                                        var inputField = $requiredInputFields[i];
                                        if (!$(inputField).val().trim()) {
                                            $(inputField).css('border', '1px solid red');
                                            $(inputField).notify('This field is required', 'error', {
                                                position: 'left top'
                                            });
                                            return;
                                        } else {
                                            $(inputField).css('border', '1px solid #ccc');
                                        }
                                    }
                                }
                            }

                            // Gather form data
                            var name = $('#update-name').val().trim() || '';
                            var line1 = $('#update-line1').val().trim() || '';
                            var line2 = $('#update-line2').val().trim() || '';
                            var city = $('#update-city').val().trim() || '';
                            var postalCode = $('#update-postalcode').val().trim() || '';
                            var region = $('#update-region').val().trim() || '';
                            var country = $('#update-country').val().trim() || '';

                            var formData = {
                                name: name,
                                email: email,
                                line1: line1,
                                line2: line2,
                                city: city,
                                postalCode: postalCode,
                                region: region,
                                country: country,
                                customerCode: customerCode
                            };

                            // Inner Promise

                            var postUrl = $('#update-customer-details-form').data('url');
                            var innerResolved = function (data) {
                                $updateDialog.dialog('close');
                                $('#dummy-div').dialog('destroy');
                                $updateDetailsBtn.notify('Customer details updated successfully!', 'success', {
                                    position: 'left top'
                                });
                            };

                            var innerRejected = function (err) {
                                $updateDialog.dialog('close');
                                $('#dummy-div').dialog('destroy');
                                $updateDetailsBtn.notify(err.message || 'Problem updating customer details. Please check logs for error details.', 'error', {
                                    position: 'left top'
                                });
                            };

                            // Post form data
                            $('.ui-dialog').LoadingOverlay('show');
                            $.ajax({
                                method: 'POST',
                                url: postUrl,
                                data: formData
                            }).done(function (result) {
                                $('.ui-dialog').LoadingOverlay('hide');
                                if (!!result.error) {
                                    innerRejected(result);
                                } else {
                                    innerResolved(result);
                                }
                            });
                        }
                    },
                    {
                        text: 'Cancel',
                        class: 'dialog-cancel-btn',
                        click: function () {
                            $(this).dialog('close');
                            $('#dummy-div').dialog('destroy');
                        }
                    }
                ],
                open: function () {
                    if ($('[type="date"]').prop('type') != 'date') {
                        $('[type="date"]').datepicker();
                    }
                    $('#update-customer-details-div').tooltip();
                }
            });
        };

        var rejected = function (err) {
            $updateDetailsBtn.notify(err.message || 'Problem updating customer details. Please check logs for error details.', 'error', {
                position: 'left top'
            });
        };

        $('body').LoadingOverlay('show');
        var promise = new Promise(function (_resolve, _reject) {
            $.ajax({
                method: 'GET',
                url: url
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

    /** Create certificate record button click */
    $('#main-area').on('click', '#create-btn', function (e) {
        e.preventDefault();
        $('body').LoadingOverlay('show');

        var $createBtn = $(this);
        var url = $createBtn.data('url');

        var email = $('#module-title').data('email') || '';
        var profileUuid = $('#module-title').data('profileuuid') || '';

        var url = $createBtn.data('url');
        url += '?email=' + email + '&profileUuid=' + profileUuid;

        var resolved = function (data) {
            $('#dummy-div').html(data);
            var $createCertificateDialog = $('#dummy-div').dialog({
                title: 'Create Certificate',
                resizable: false,
                draggable: false,
                top: '0',
                height: 600,
                width: 550,
                modal: true,
                buttons: [
                    {
                        text: 'Close',
                        class: 'dialog-cancel-btn',
                        click: function () {
                            $(this).dialog('close');
                            $('#dummy-div').dialog('destroy');
                        }
                    }
                ],
                open: function () {
                    if ($('[type="date"]').prop('type') != 'date') {
                        $('[type="date"]').datepicker();
                    }
                    $('#create-cert-form-div').tooltip();

                    $("select.update-exposureZone").change (function () {  
                        /** Gather form values */
                        var customerCode = $('#create-cert-div-form').data('customercode') || '';
                        var createcerttoken = $('#create-cert-div-form').data('tkn') || '';
                        // Fetching ship zone
                        var selectedCountry = $(this).children("option:selected").val();
                        /** Initialising GenCert with required parameters. For optional parameters and callback functions, please refer documentation. */
                        GenCert.init(
                                document.getElementById("form_container"), 
                                {
                                    token: createcerttoken,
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
            });
        };

        var rejected = function (err) {
            $createBtn.notify(err.message || 'Problem creating certificate record. Please check logs for error details.', 'error', {
                position: 'left top'
            });
        };

        var promise = new Promise(function (_resolve, _reject) {
            $.ajax({
                method: 'GET',
                url: url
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
                            $('#dummy-div').dialog('destroy');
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

    $('#main-area').on('click', '#edit-btn', function (e) {
        e.preventDefault();
        var $viewBtn = $(this);
        if ($viewBtn.hasClass('disabled')) {
            return;
        }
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
                    var unlinkPreference = false; // document.getElementById('delete-cert-checkbox').checked || false;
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

    $('#main-area').on('click', '#create-customer-btn', function (e) {
        e.preventDefault();
        var $createCustomerBtn = $(this);

        var postUrl = $createCustomerBtn.data('posturl');

        var email = $('#module-title').data('email') || '';
        var profileUuid = $('#module-title').data('profileuuid') || '';

        var url = $createCustomerBtn.data('url');
        url += '?email=' + email + '&profileUuid=' + profileUuid;

        var resolved = function (data) {
            $('#dummy-div').html(data);
            var $createDialog = $('#dummy-div').dialog({
                title: 'Create Customer Record',
                resizable: false,
                draggable: false,
                top: '0',
                height: 600,
                width: 550,
                modal: true,
                buttons: [
                    {
                        text: 'Create',
                        class: 'create-customer-btn',
                        click: function () {
                            email = $('#update-email').val();
                            var customerCode = $('#update-customer-details-form').data('customercode') || '';

                            const re = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

                            if (!email || !re.test(String(email).toLowerCase())) {
                                $('#update-email').css('border', '1px solid red');
                                $('#update-email').notify('Invalid Email ID', 'error', {
                                    position: 'left top'
                                });
                                return;
                            } else {
                                var $requiredInputFields = $('#update-customer-details-form').find('input.required');
                                if ($requiredInputFields.length) {
                                    for (var i = 0; i < $requiredInputFields.length; i++) {
                                        var inputField = $requiredInputFields[i];
                                        if (!$(inputField).val().trim()) {
                                            $(inputField).css('border', '1px solid red');
                                            $(inputField).notify('This field is required', 'error', {
                                                position: 'left top'
                                            });
                                            return;
                                        } else {
                                            $(inputField).css('border', '1px solid #ccc');
                                        }
                                    }
                                }
                            }

                            // Gather form data
                            var name = $('#update-name').val().trim() || '';
                            var line1 = $('#update-line1').val().trim() || '';
                            var line2 = $('#update-line2').val().trim() || '';
                            var city = $('#update-city').val().trim() || '';
                            var postalCode = $('#update-postalcode').val().trim() || '';
                            var region = $('#update-region').val().trim() || '';
                            var country = $('#update-country').val().trim() || '';

                            var formData = {
                                name: name,
                                email: email,
                                line1: line1,
                                line2: line2,
                                city: city,
                                postalCode: postalCode,
                                region: region,
                                country: country,
                                customerCode: customerCode
                            };

                            // Inner Promise

                            var innerResolved = function (data) {
                                $createDialog.dialog('close');
                                $('#dummy-div').dialog('destroy');
                                
                                window.location.href = window.location.href;
                            };

                            var innerRejected = function (err) {
                                $createDialog.dialog('close');
                                $('#dummy-div').dialog('destroy');
                                $createCustomerBtn.notify(err.message || 'Problem updating customer details. Please check logs for error details.', 'error', {
                                    position: 'left top'
                                });
                            };

                            // Post form data
                            $('body').LoadingOverlay('show');
                            $.ajax({
                                method: 'POST',
                                url: postUrl,
                                data: formData
                            }).done(function (result) {
                                $('body').LoadingOverlay('hide');
                                if (!!result.error) {
                                    innerRejected(result);
                                } else {
                                    innerResolved(result);
                                }
                            });
                        }
                    },
                    {
                        text: 'Cancel',
                        class: 'dialog-cancel-btn',
                        click: function () {
                            $(this).dialog('close');
                            $('#dummy-div').dialog('destroy');
                        }
                    }
                ],
                open: function () {
                    if ($('[type="date"]').prop('type') != 'date') {
                        $('[type="date"]').datepicker();
                    }
                    $('#update-customer-details-div').tooltip();
                }
            });
        };

        var rejected = function (err) {
            $createCustomerBtn.notify(err.message || 'Problem updating customer details. Please check logs for error details.', 'error', {
                position: 'left top'
            });
        };

        $('body').LoadingOverlay('show');
        var promise = new Promise(function (_resolve, _reject) {
            $.ajax({
                method: 'GET',
                url: url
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
}

/**
 * Makes a request to controller for certexpress invite
 */
function certExpressInvite($, $dialog, postUrl, email, customerCode) {
    $('.ui-dialog').LoadingOverlay('show');
    var done = function (data) {
        $('.ui-dialog').LoadingOverlay('hide');
        if (data) {
            if (!!data.success) {
                $('#invite-btn').notify('Invitation sent successfully!', 'success', {
                    position: 'left top'
                });
            } else {
                $('#invite-btn').notify(data.message || 'Problem sending the invitation. Please check logs for error details.', 'error', {
                    position: 'left top'
                });
            }
        }
        $dialog.dialog('close');
    };

    var promise = new Promise(function (_resolve, _reject) {
        $.ajax({
            method: 'POST',
            url: postUrl,
            data: { email: email, customerCode: customerCode }
        }).done(function (result) {
            done(result);
        });
    });
}
