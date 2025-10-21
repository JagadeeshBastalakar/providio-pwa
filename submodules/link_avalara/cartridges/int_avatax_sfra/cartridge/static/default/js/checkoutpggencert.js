$(document).ready (function () {  
    var tknparam = $('#checkoutgencard').data("tkn");
    var envtype = $('#checkoutgencard').data("envtype") || 'Sandbox';
    if(envtype === 'Production'){
        $('head').append('<script class="gencert_prod" type="text/javascript" src="https://app.certcapture.com/gencert2/js"></script>');
        $('head').find('.gencert_sbx').remove();

    }else{
        $('head').append('<script class="gencert_sbx" type="text/javascript" src="https://sbx.certcapture.com/gencert2/js"></script>');
        $('head').find('.gencert_prod').remove();
    }

    $("select.gencert-exposureZone").change (function () {  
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
});  