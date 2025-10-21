import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

async function getAdminOauthToken() {
    const tokenUrl = `${getAppOrigin()}/get-admin-token`
    return await fetch(tokenUrl, {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded'}
    })
        .then((res) => res.json())
        .then((json) => {
            return json
        })
}

export default async function getContentSlot(req, res) {
    try {
        const params = req?.query?.params
        const token = await getAdminOauthToken()
        if (token) {
            const apiUrl = `https://${process.env.HOST}/s/-/dw/data/${process.env.OCAPI_DATA_API_VERSION}/sites/${process.env.COMMERCE_API_SITE_ID}/slots/${params}`

            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token.access_token}`
                }
            })

            if (!response.ok) {
                throw new Error('Failed to Fetch Content Slot')
            }

            const responseData = await response.json()

            res.status(200).json({
                message: 'Content Slots are fetched Successfully',
                data: responseData
            })
        }
    } catch (error) {
        res.status(400).send({error: error.message, status: 'fail'})
    }
}
