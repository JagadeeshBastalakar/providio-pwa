import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

export default async function getContentAsset(req, res) {
    const token = req?.query?.token
    const assetIds = req?.query?.ids

    try {
        if (token) {
            const apiUrl = `${getAppOrigin()}/mobify/proxy/api/custom/content-assets/v1/organizations/${
                process.env.COMMERCE_API_ORG_ID
            }/content-asset?c_asset_id=${assetIds}&siteId=${process.env.COMMERCE_API_SITE_ID}`

            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                }
            }).then((resp) => {
                return resp.json()
            })

            res.status(200).json(response)
        }
    } catch (error) {
        return res.status(500).json({error: error.message})
    }
}
