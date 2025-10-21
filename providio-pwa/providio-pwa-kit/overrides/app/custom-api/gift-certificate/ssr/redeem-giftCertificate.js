import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

export default async function redeemGC(req, res) {
    const token = req?.body?.token
    const localeValue = req?.body?.locale
    const orderId = req?.body?.c_orderId
    try {
        const apiUrl = `${getAppOrigin()}/mobify/proxy/api/custom/redeem-gift-certificate/v1/organizations/${
            process.env.COMMERCE_API_ORG_ID
        }/redeemGiftCertificate?c_orderId=${orderId}&siteId=${
            process.env.COMMERCE_API_SITE_ID
        }&locale=${localeValue}`

        const response = await fetch(apiUrl, {
            method: 'POST',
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
        console.error('Error while redeem gift certificate: exception occurred', error.message)
        return res.status(500).json({error: error.message})
    }
}
