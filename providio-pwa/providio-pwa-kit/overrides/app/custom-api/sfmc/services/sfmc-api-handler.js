import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

const getSfmcAPIKeys = async () => {
    const appOrigin = getAppOrigin()
    try {
        const sfmcApikeysURL = appOrigin + '/sfmc-api-keys'
        const sfmcAPIKeysResult = await fetch(sfmcApikeysURL, {
            method: 'POST'
        })
            .then((resp) => {
                return resp.json()
            })
            .catch((err) => {
                return err
            })
        return sfmcAPIKeysResult
    } catch (error) {
        console.log('error', error)
    }
}

const getAuthSfmcToken = async () => {
    const url = `${getAppOrigin()}/sfmc/auth-token`
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'}
        })

        if (!response.ok) {
            throw new Error(`Error fetching auth token: ${response.status}`)
        }

        const data = await response.json()

        return data.access_token
    } catch (error) {
        console.error('Error fetching SFMC auth token:', error)
        return undefined
    }
}

const sendSfmcNewsLetterEmail = async (subscriptionData) => {
    const url = `${getAppOrigin()}/sfmc/send-newsletter-email`
    const response = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({subscriptionData})
    })
        .then((response) => response.json())
        .then((result) => result)

    return response
}

const sendSfmcEmail = async (payload) => {
    const url = `${getAppOrigin()}/sfmc/send-email`
    const response = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({payload})
    })
        .then((response) => response.json())
        .then((result) => result)

    return response
}

export {getSfmcAPIKeys, getAuthSfmcToken, sendSfmcEmail, sendSfmcNewsLetterEmail}
