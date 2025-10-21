/**
 * * Utility class for fetching Stripe API keys.
 * Asynchronously fetches the publishable and secret Stripe API keys.
 * @async
 * @returns {{success: boolean, publishablekey: string|null, secretkey: string|null, error: any}}
 * Returns an object containing the success status, publishable and secret keys, and error information if any.
 * @throws {Error} If there's an error during the API call or processing.
 */

import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

class getApiKeys {
    #appOriginUrl
    constructor() {
        this.#appOriginUrl = `${getAppOrigin()}`
    }

    async getPublishableKey() {
        /**
         * TODO: auth token valid 24h.
         * Consider storing it somewhere to reduce number of auth calls
         */
        try {
            const stripePublishableUrl = `${this.#appOriginUrl}/stripe-api-keys`
            const stripePublishableUrlResult = await fetch(stripePublishableUrl, {
                method: 'POST'
            })
                .then((resp) => {
                    return resp.json()
                })
                .catch((err) => {
                    console.log
                    return err
                })
            const publishablekey = stripePublishableUrlResult?.publishablekey
            const secretkey = stripePublishableUrlResult?.secretkey
            if (publishablekey && secretkey) {
                return {success: true, publishablekey, secretkey, error: null}
            }

            return {success: false, publishablekey: null, error: stripePublishableUrlResult}
        } catch (e) {
            return new Error(e)
        }
    }
}

export default getApiKeys
