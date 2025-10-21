import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

export default async function guestOrderLookUp(req, res) {
    const authHeader = req.headers.authorization
    const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null

    if (!token) {
        return res.status(401).json({error: 'Unauthorized: Token missing'})
    }

    const {c_orderNo, c_email, c_postalCode, c_lines, c_subAPI} = req.query || {}
    try {
        const queryParams = new URLSearchParams({
            c_email,
            c_postalCode,
            siteId: process.env.COMMERCE_API_SITE_ID,
            ...(c_lines && {c_lines}),
            ...(c_subAPI && {c_subAPI})
        })

        const apiUrl = `${getAppOrigin()}/mobify/proxy/api/custom/guest-order/v1/organizations/${
            process.env.COMMERCE_API_ORG_ID
        }/${c_orderNo}?${queryParams}`

        const response = await fetch(apiUrl, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            }
        })

        if (!response.ok) {
            const errorBody = await response.text()
            console.error(`API Error: ${response.status} - ${errorBody}`)
            return res.status(response.status).json({error: 'Failed to fetch guest order'})
        }

        const data = await response.json()
        return res.status(200).json(data)
    } catch (error) {
        console.error('Error while fetching guest order details:', error.message)
        return res.status(500).json({error: error.message})
    }
}
