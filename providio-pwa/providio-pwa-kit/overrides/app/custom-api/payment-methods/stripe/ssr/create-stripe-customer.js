import Stripe from 'stripe'
import stripeAPIKeys from './stripe-api-keys'

export default async function (req, res) {
    const stripeAPIKeysResults = await stripeAPIKeys()
    const stripe = Stripe(stripeAPIKeysResults.secretkey)
    const {name, email} = req.body

    try {
        const createStripeCustomerResult = await stripe.customers.create({
            name: name,
            email: email
        })

        res.status(200).send({
            createStripeCustomerResult: createStripeCustomerResult
        })
    } catch (error) {
        res.status(400).send({error: error.message})
    }
}
