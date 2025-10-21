import {nanoid} from 'nanoid'
import {encode as base64encode} from 'base64-arraybuffer'

// Creates Code Verifier use for PKCE auth flow.

export const createCodeVerifier = () => nanoid(128)
export const generateCodeChallenge = async (codeVerifier) => {
    if (!codeVerifier) throw new Error('No code verifier provided')

    try {
        const encoder = new TextEncoder()
        const data = encoder.encode(codeVerifier)
        const digest = await window.crypto.subtle.digest('SHA-256', data)

        const base64Digest = base64encode(digest)

        return base64Digest.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
    } catch (error) {
        throw new Error(`Failed to generate code challenge: ${error.message}`)
    }
}

export const redirectToAuthURL = (
    proxy,
    idp,
    codeChallenge,
    slasCallbackEndpoint,
    clientId,
    siteId,
    organizationId
) => {
    const params = new URLSearchParams({
        redirect_uri: slasCallbackEndpoint,
        client_id: clientId,
        code_challenge: codeChallenge,
        response_type: 'code',
        channel_id: siteId,
        hint: idp
    })

    const url = `${proxy}/shopper/auth/v1/organizations/${organizationId}/oauth2/authorize?${params.toString()}`
    console.log(url)

    window.location.assign(url)
}
