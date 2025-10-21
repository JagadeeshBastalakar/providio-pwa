/*
 * This is used to detach the payment method from customer
 */

import Stripe from 'stripe'

export default async function (stripeAPIKeysResults, req, res) {
    const stripe = Stripe(stripeAPIKeysResults.secretkey)
    const {paymentMethodId} = req.body

    try {
        await stripe.paymentMethods.detach(paymentMethodId)

        res.status(200).send({
            message: 'Payment method detached successfully'
        })
    } catch (error) {
        res.status(400).send({error: error.message})
    }
}
