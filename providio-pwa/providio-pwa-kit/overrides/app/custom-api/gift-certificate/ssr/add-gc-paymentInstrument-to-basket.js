import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

export default async function addGcPaymentInstrumentToBasket(req, res) {
    const token = req?.body?.token
    const basketId = req?.body?.basketId
    const amount = req?.body?.amount
    const giftCertificateCode = req?.body?.giftCertificateCode
    const paymentMethodId = req?.body?.paymentMethodId

    try {
        const apiUrl = `${getAppOrigin()}/mobify/proxy/api/checkout/shopper-baskets/v2/organizations/${
            process.env.COMMERCE_API_ORG_ID
        }/baskets/${basketId}/payment-instruments?siteId=${process.env.COMMERCE_API_SITE_ID}`

        let response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                amount: amount,
                giftCertificateCode: giftCertificateCode,
                paymentMethodId: paymentMethodId
            })
        })
            .then((res) => res.json())
            .then((json) => {
                return json
            })

        return res.status(200).json(response)
    } catch (error) {
        return res.status(500).json({error: error.message})
    }
}
