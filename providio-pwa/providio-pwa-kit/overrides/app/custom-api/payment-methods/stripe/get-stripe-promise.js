/**
 ** Returns a Stripe.js instance if Stripe is one of the applicable payment methods.
 * @async
 * @param {Object} paymentMethods - An object containing the available payment methods.
 * @returns {object|null} - A promise that resolves to a Stripe object
 * @throws {Error} If there's an error during the process of fetching the Stripe publishable key or loading Stripe.js.
 */

import {loadStripe} from '@stripe/stripe-js'
import getApiKeys from './get-api-keys'

const GetStripePromise = async () => {
    try {
        const StripeApi = new getApiKeys()
        const stripeResult = await StripeApi.getPublishableKey()
        return loadStripe(stripeResult.publishablekey)
    } catch (error) {
        console.log('get-stripe-promise.js: error ', error.messgae)
    }
}

export default GetStripePromise
