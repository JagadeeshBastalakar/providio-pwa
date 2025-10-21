import {getAuthSfmcToken} from '../services/sfmc-api-handler'
import {getSfmcAPIKeys} from '../services/sfmc-api-handler'
export const sendCustomerSfmcEmail = async (req, res) => {
    const {payload} = req.body
    const sfmcConfig = await getSfmcAPIKeys()
    const token = await getAuthSfmcToken()

    const url = `https://${sfmcConfig.sfmcKeysResults.subDomain}.rest.marketingcloudapis.com/messaging/v1/messageDefinitionSends/key:${payload.key}/send`

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(payload.payload)
        })
        if (!response.ok) {
            throw new Error('Failed to send order confirmation email')
        }
        const responseData = await response.json()
        res.status(200).send({
            success: true,
            data: responseData
        })
    } catch (error) {
        res.status(400).send({error: error.message})
    }
}
