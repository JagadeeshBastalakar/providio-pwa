import createGC from './create-giftCertificate'
import redeemGC from './redeem-giftCertificate'
import addGiftCertificateToBasket from './add-giftCertificate-to-basket'
import getGiftCertificateCode from './get-giftCertificate-code'
import addGcPaymentInstrumentToBasket from './add-gc-paymentInstrument-to-basket'
import removeGcPaymentInstrumentFromBasket from './remove-gc-paymentInstrument-from-basket'

function registerGiftCertificateEndpoints(app) {
    // create Gift certificate
    app.put('/create-gift-certificate', async (req, res) => {
        createGC(req, res)
    })

    // redeem gift certificate
    app.post('/redeem-gift-certificate', async (req, res) => {
        redeemGC(req, res)
    })

    // add gift certificate to basket
    app.post('/add-gift-certificate-to-basket', async (req, res) => {
        addGiftCertificateToBasket(req, res)
    })

    // get gift certificate code
    app.post('/get-gift-certificate-code', async (req, res) => {
        getGiftCertificateCode(req, res)
    })

    // add paymentInstrument for giftCertificate
    app.post('/add-gc-paymentInstrument-to-Basket', async (req, res) => {
        addGcPaymentInstrumentToBasket(req, res)
    })

    // remove paymentInstrument for giftCertificate
    app.delete('/remove-paymentInstrument-from-Basket', async (req, res) => {
        removeGcPaymentInstrumentFromBasket(req, res)
    })
}

export {registerGiftCertificateEndpoints}
