/*
 * This is used to fetch Stripe Api Keys from env file
 */
import Stripe from 'stripe'
import stripeAPIKeys from './stripe-api-keys'

export default async function (req, res) {
    const stripeAPIKeysResults = await stripeAPIKeys()
    const stripe = Stripe(stripeAPIKeysResults.secretkey)
    const {amount, currency, metadata, customer, payment_method_types} = req.body

    try {
        const paymentIntent = await stripe.paymentIntents.create({
            amount: amount,
            payment_method_types: payment_method_types,
            currency: currency,
            customer: customer,
            metadata: metadata, // if we want to capture manually then add this capture_method: 'manual'
            payment_method_options: {
                card: {
                    setup_future_usage: 'off_session'
                }
            }
        })

        if (!paymentIntent) {
            throw new Error('Failed to create payment intent')
        }

        res.status(200).send({
            paymentIntent: paymentIntent
        })
    } catch (error) {
        res.status(400).send({error: error.message})
    }
}
