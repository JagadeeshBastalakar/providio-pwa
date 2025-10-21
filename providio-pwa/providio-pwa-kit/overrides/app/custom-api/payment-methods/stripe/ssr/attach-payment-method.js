/**
 * This is used to attach the payment method to customer
 */
import Stripe from 'stripe'

export default async function (stripeAPIKeysResults, req, res) {
    const stripe = Stripe(stripeAPIKeysResults.secretkey)
    const {customerId, paymentMethodId} = req.body

    try {
        const paymentMethod = await stripe.paymentMethods.attach(paymentMethodId, {
            customer: customerId
        })

        // Set the attached payment method as the default for the customer
        await stripe.customers.update(customerId, {
            invoice_settings: {
                default_payment_method: paymentMethod.id
            }
        })

        res.status(200).send({
            message: 'Payment method attached and set as default successfully'
        })
    } catch (error) {
        res.status(400).send({error: error.message})
    }
}
