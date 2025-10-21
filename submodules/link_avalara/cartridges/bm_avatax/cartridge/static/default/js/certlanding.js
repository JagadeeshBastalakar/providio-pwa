jQuery(document).ready(function ($) {
    main($);
    $('body').css('display', 'block');
});

function main($) {
    $('#main-area').tooltip();

    $.LoadingOverlaySetup({
        background: 'rgba(255, 255, 255, 0.8)',
        image: $('#main-pane').data('img'),
        minSize: 10,
        maxSize: 80,
        imageAnimation: ''
    });
    /**
     * Show all customers link
     */
    $('#main-area').on('click', '.show-customers-btn', function (e) {
        e.preventDefault();
        // Redirect to the show all customers page
        var url = $(this).data('url');

        // Re-instate the query params from the URL
        var queryObject = window.location.href.parseQuery();
        var queryKeys = Object.keys(queryObject);
        for (var i = 0; i < queryKeys.length; i++) {
            if (i === 0) {
                url += '?';
            }
            url += queryKeys[i].toString().trim() + '=' + queryObject[queryKeys[i]].toString().trim() + '';
            if (i < queryKeys.length) {
                url += '&';
            }
        }
        window.location.href = url;
    });

    /** Invite customers click handler */
    $('#main-pane').on('click', '#invite-btn', function (e) {
        e.preventDefault();
        var url = $(this).data('url');

        $('body').LoadingOverlay('show');
        var resolved = function (data) {
            $('#dummy-div').html(data);
            $('#customer-invite-form').tooltip();
            $('#dummy-div').dialog({
                title: 'Avalara CertExpress Invite',
                resizable: false,
                draggable: false,
                top: '0',
                height: 330,
                width: 500,
                modal: true,
                buttons: [
                    {
                        text: 'Send',
                        class: 'dialog-send-btn',
                        click: function () {
                            var postUrl = $('#invite-form').data('url');
                            var email = $('#invite-email').val();
                            var customerCode = $('#customer-code').val() || '';

                            const re = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

                            if (!email || !re.test(String(email).toLowerCase())) {
                                // $('#invite-email').css('border', 'red');
                                $('#invite-email').css('border', '1px solid red').effect('shake');
                                return;
                            }
                            if (!customerCode) {
                                $('#customer-code').css('border', '1px solid red').effect('shake');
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

        var promise = new Promise(function (resolve, reject) {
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

    /**
     * Show all certinvites
     */
    $('#main-area').on('click', '#view-invites-button', function (e) {
        e.preventDefault();
        // Redirect to the show all customers page
        var url = $(this).data('url');

        // Re-instate the query params from the URL
        var queryObject = window.location.href.parseQuery();
        var queryKeys = Object.keys(queryObject);
        for (var i = 0; i < queryKeys.length; i++) {
            if (i === 0) {
                url += '?';
            }
            url += queryKeys[i].toString().trim() + '=' + queryObject[queryKeys[i]].toString().trim() + '';
            if (i < queryKeys.length) {
                url += '&';
            }
        }
        window.location.href = url;
    });
}

/**
 * Makes a request to controller for certexpress invite
 */
function certExpressInvite($, $dialog, postUrl, email, customerCode) {
    $('body').LoadingOverlay('show');
    var done = function (data) {
        $('body').LoadingOverlay('hide');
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
        $('#dummy-div').dialog('destroy');
    };

    var promise = new Promise(function (resolve, reject) {
        $.ajax({
            method: 'POST',
            url: postUrl,
            data: { email: email, customerCode: customerCode }
        }).done(function (result) {
            done(result);
        });
    });
}
