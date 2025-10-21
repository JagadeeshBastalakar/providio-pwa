/*
 * This is used to confirm the payment
 */
import Stripe from 'stripe'
import stripeAPIKeys from './stripe-api-keys'

export default async function (req, res) {
    const stripeAPIKeysResults = await stripeAPIKeys()
    const stripe = Stripe(stripeAPIKeysResults.secretkey)
    const {paymentIntentId, confirmationTokenId, confirmationUrl, payment_method_types} = req.body

    try {
        const paymentConfirmResult = await stripe.paymentIntents.confirm(paymentIntentId, {
            return_url: confirmationUrl,
            confirmation_token: confirmationTokenId,
            payment_method_types: payment_method_types
        })

        res.status(200).send({
            paymentConfirmResult: paymentConfirmResult
        })
    } catch (error) {
        res.status(400).send({error: error.message})
    }
}
