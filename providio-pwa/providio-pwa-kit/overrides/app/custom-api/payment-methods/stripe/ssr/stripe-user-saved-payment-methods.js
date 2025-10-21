/*
 * Fetches saved payment methods associated with a customer from Stripe
 */

import Stripe from 'stripe'

export default async function (stripeAPIKeysResults, req, res) {
    const stripe = Stripe(stripeAPIKeysResults.secretkey)
    const {customerId} = req.body

    try {
        const paymentMethods = await stripe.paymentMethods.list({
            customer: customerId,
            type: 'card'
        })

        res.status(200).send({
            paymentMethods: paymentMethods.data
        })
    } catch (error) {
        res.status(400).send({error: error.message})
    }
}
