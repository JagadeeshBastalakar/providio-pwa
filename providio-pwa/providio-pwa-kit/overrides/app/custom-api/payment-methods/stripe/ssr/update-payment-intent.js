/*
 * This is used to update payment intent with Order number
 */
import Stripe from 'stripe'
import stripeAPIKeys from './stripe-api-keys'

export default async function (req, res) {
    const stripeAPIKeysResults = await stripeAPIKeys()
    const stripe = Stripe(stripeAPIKeysResults.secretkey)
    const {paymentIntentId, orderNo, updatedAmount, payment_method_types} = req.body

    try {
        const updatePaymentResult = await stripe.paymentIntents.update(paymentIntentId, {
            amount: updatedAmount,
            payment_method_types: payment_method_types,
            metadata: {
                order_id: orderNo
            }
        })

        res.status(200).send({
            updatePaymentResult: updatePaymentResult
        })
    } catch (error) {
        res.status(400).send({error: error.message})
    }
}
