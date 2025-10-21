import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

export default async function mergeWishlist(req, res) {
    const token = req?.body?.token
    const localeValue = req?.body?.locale
    const wishlist = req?.body?.c_wishlist
    try {
        const apiUrl = `${getAppOrigin()}/mobify/proxy/api/custom/merge-wishlist/v1/organizations/${
            process.env.COMMERCE_API_ORG_ID
        }/mergeWishlist?c_wishlist=${wishlist}&siteId=${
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
        console.error('Error while merging wishist: exception occurred', error.message)
        return res.status(500).json({error: error.message})
    }
}
