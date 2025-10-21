import Stripe from 'stripe'
import stripeAPIKeys from './stripe-api-keys'

export default async function (req, res) {
    const stripeAPIKeysResults = await stripeAPIKeys()
    const stripe = Stripe(stripeAPIKeysResults.secretkey)
    const {paymentMethodId} = req.body
    try {
        const paymentMethodResult = await stripe.paymentMethods.retrieve(paymentMethodId)

        res.status(200).send({
            paymentMethodResult: paymentMethodResult
        })
    } catch (error) {
        res.status(400).send({error: error.message})
    }
}
