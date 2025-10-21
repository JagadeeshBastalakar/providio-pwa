/**
 * This is used to create a customer session for registered users to save the cards
 */
import Stripe from 'stripe'
import stripeApiKeys from './stripe-api-keys'

export default async function (req, res) {
    const stripeAPIKeysResults = await stripeApiKeys()
    const stripe = Stripe(stripeAPIKeysResults.secretkey)
    const {customerId} = req.body

    try {
        const customerSession = await stripe.customerSessions.create({
            customer: customerId,
            components: {
                payment_element: {
                    enabled: true,
                    features: {
                        payment_method_redisplay: 'enabled',
                        payment_method_save: 'enabled',
                        payment_method_save_usage: 'on_session',
                        payment_method_remove: 'enabled'
                    }
                }
            }
        })

        res.status(200).send({
            customerSession: customerSession
        })
    } catch (error) {
        res.status(400).send({error: error.message})
    }
}
