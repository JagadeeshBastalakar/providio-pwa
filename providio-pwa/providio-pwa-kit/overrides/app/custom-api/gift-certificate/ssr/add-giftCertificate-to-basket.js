import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

export default async function addGiftCertificateToBasket(req, res) {
    const token = req?.body?.token
    const basketId = req?.body?.basketId
    const amount = req?.body?.amount
    const recipientEmail = req?.body?.recipientEmail
    const shipmentId = req?.body?.shipmentId
    const recipientName = req?.body?.recipientName
    const senderName = req?.body?.senderName
    const message = req?.body?.message
    try {
        const apiUrl = `${getAppOrigin()}/mobify/proxy/api/checkout/shopper-baskets/v2/organizations/${
            process.env.COMMERCE_API_ORG_ID
        }/baskets/${basketId}/gift-certificate-items?siteId=${process.env.COMMERCE_API_SITE_ID}`

        let response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                amount: amount,
                recipientEmail: recipientEmail,
                shipmentId: shipmentId,
                recipientName: recipientName,
                senderName: senderName,
                message: message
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
