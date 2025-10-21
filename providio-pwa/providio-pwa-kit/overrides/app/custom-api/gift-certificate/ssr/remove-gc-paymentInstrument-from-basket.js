import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

export default async function removeGcPaymentInstrumentFromBasket(req, res) {
    const token = req?.query?.token
    const basketId = req?.query?.basketId
    const paymentInstrumentId = req?.query?.paymentInstrumentId

    try {
        const apiUrl = `${getAppOrigin()}/mobify/proxy/api/checkout/shopper-baskets/v2/organizations/${
            process.env.COMMERCE_API_ORG_ID
        }/baskets/${basketId}/payment-instruments/${paymentInstrumentId}?siteId=${
            process.env.COMMERCE_API_SITE_ID
        }`

        let response = await fetch(apiUrl, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            }
        })
            .then((resp) => {
                return resp.json()
            })
            .catch((error) => {
                return error
            })

        return res.status(200).json(response)
    } catch (error) {
        return res.status(500).json({error: error.message})
    }
}
