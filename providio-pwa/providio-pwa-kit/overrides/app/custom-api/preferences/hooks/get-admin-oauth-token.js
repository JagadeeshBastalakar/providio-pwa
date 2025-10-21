/* eslint-disable @typescript-eslint/no-var-requires */
const {getConfig} = require('@salesforce/pwa-kit-runtime/utils/ssr-config')

const getAdminOauthToken = async (req, res) => {
    const {app} = getConfig()
    const {organizationId} = app.commerceAPI.parameters
    const tokenHost = process.env['SFCC_ADMIN_OAUTH_TOKEN_URL']
    const clientID = process.env['SFCC_API_CLIENT_ID']
    const clientSecret = process.env['SFCC_API_CLIENT_SECRET']
    const scopes = process.env['SFCC_OAUTH_SCOPES']
    const orgArray = organizationId.split('_')
    const realm = orgArray[2]
    const instance = orgArray[3]

    try {
        const tokenUrl = 'https://' + tokenHost
        const encodeClient = Buffer.from(`${clientID}:${clientSecret}`).toString('base64')
        const scope = `SALESFORCE_COMMERCE_API:${realm}_${instance} ${scopes}`

        const params = new URLSearchParams()
        params.append('grant_type', 'client_credentials')
        params.append('scope', scope)

        const response = await fetch(tokenUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Authorization: `Basic ${encodeClient}`
            },
            body: params.toString()
        }).then((res) => {
            return res.json()
        })
        res.status(200).send({
            access_token: response?.access_token
        })
    } catch (error) {
        res.status(500).send({
            error: true,
            message: 'Exception occured'
        })
    }
}

module.exports = getAdminOauthToken
