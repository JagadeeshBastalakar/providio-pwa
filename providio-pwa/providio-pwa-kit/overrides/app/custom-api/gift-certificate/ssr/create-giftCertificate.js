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

export default async function createGC(req, res) {
    try {
        const gcData = req.body // Extract gcData from the request body
        const token = await getAdminOauthToken()
        if (token) {
            const apiUrl = `https://${process.env.COMMERCE_API_SHORT_CODE}.api.commercecloud.salesforce.com/pricing/gift-certificates/v1/organizations/${process.env.COMMERCE_API_ORG_ID}/gift-certificates?siteId=${process.env.COMMERCE_API_SITE_ID}`

            const response = await fetch(apiUrl, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token.access_token}`
                },
                body: JSON.stringify({
                    amount: {
                        currencyMnemonic: 'USD',
                        value: gcData.amount
                    },
                    message: gcData.message,
                    senderName: gcData.senderName,
                    recipientName: gcData.recipientName,
                    recipientEmail: gcData.recipientEmail,
                    status: 'issued',
                    orderNo: gcData.orderNo,
                    enabled: true
                })
            })

            if (!response.ok) {
                throw new Error('Failed to create gift certificate')
            }

            const responseData = await response.json()
            res.status(200).json({message: 'Gift certificate created', data: responseData})
        }
    } catch (error) {
        res.status(500).send({
            error: true,
            message: `Error creating gift certificate: ${error}`
        })
    }
}
