import Stripe from 'stripe'
import stripeAPIKeys from './stripe-api-keys'

export default async function (req, res) {
    const stripeAPIKeysResults = await stripeAPIKeys()
    const stripe = Stripe(stripeAPIKeysResults.secretkey)
    const {customerId} = req.body

    try {
        const setupIntent = await stripe.setupIntents.create({
            customer: customerId,
            payment_method_types: ['card']
        })

        res.status(200).send({
            setupIntent: setupIntent
        })
    } catch (error) {
        res.status(400).send({error: error.message})
    }
}
