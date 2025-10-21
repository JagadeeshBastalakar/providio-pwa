/**
 * This is used to retrieve stripe payment intent using client secret
 */
import Stripe from 'stripe'
import stripeApiKeys from './stripe-api-keys'

export default async function (req, res) {
    const stripeAPIKeysResults = await stripeApiKeys()
    const stripe = Stripe(stripeAPIKeysResults.secretkey)
    const {client_secret} = req.body

    try {
        const paymentIntent = await stripe.paymentIntents.retrieve(client_secret)

        res.status(200).send({
            paymentIntent: paymentIntent
        })
    } catch (error) {
        res.status(400).send({error: error.message})
    }
}
