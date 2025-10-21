import sfmcKeys from '../sfmc-api-keys'

export const getSfmcAuthToken = async (req, res) => {
    const sfmcConfig = await sfmcKeys()
    const url = `https://${sfmcConfig.subDomain}.auth.marketingcloudapis.com/v2/token`

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                grant_type: 'client_credentials',
                client_id: sfmcConfig.clientId,
                client_secret: sfmcConfig.clientSecret
            })
        })

        if (!response.ok) {
            throw new Error(`SFMC Auth Request failed : ${response.status}`)
        }

        const data = await response.json()

        if (!data.access_token) {
            throw new Error('SFMC Auth Error access_token')
        }
        res.status(200).send({access_token: data.access_token})
    } catch (error) {
        console.error('Error authenticating with SFMC:', error)
        res.status(500).send({
            error: true,
            message: 'Failed to retrieve SFMC auth token'
        })
    }
}
