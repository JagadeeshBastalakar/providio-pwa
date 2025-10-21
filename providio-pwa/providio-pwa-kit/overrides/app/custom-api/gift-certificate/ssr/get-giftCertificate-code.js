import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

export default async function getGiftCertificateCode(req, res) {
    const token = req?.body?.token
    const giftCertificateCode = req?.body?.giftCertificateCode
    try {
        const apiUrl = `${getAppOrigin()}/mobify/proxy/api/pricing/shopper-gift-certificates/v1/organizations/${
            process.env.COMMERCE_API_ORG_ID
        }/gift-certificate?siteId=${process.env.COMMERCE_API_SITE_ID}`

        let response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                giftCertificateCode: giftCertificateCode
            })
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
