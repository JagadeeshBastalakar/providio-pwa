import Stripe from 'stripe'
import stripeAPIKeys from './stripe-api-keys'
import {HandleOrder} from '../../../order/handle-order'

export default async function (req, res) {
    const stripeAPIKeysResults = await stripeAPIKeys()
    const endpointSecret = process.env['STRIPE_END_POINT_SECRET']
    const stripe = Stripe(stripeAPIKeysResults.secretkey)
    const sig = req.headers['stripe-signature']
    let event
    try {
        event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret)
        const metadata = event?.data?.object?.metadata
        const orderNo = metadata?.order_id
        const orderApi = new HandleOrder()
        if (event?.type === 'payment_intent.succeeded' && orderNo) {
            await orderApi.updateOrderConfirmationStatus(orderNo, 'confirmed')
            await orderApi.updateOrderExportStatus(orderNo, 'ready')
            await orderApi.updateOrderStatus(orderNo, 'new')
        } else if (event?.type === 'payment_intent.payment_failed') {
            await orderApi.updateOrderConfirmationStatus(orderNo, 'not_confirmed')
            await orderApi.updateOrderExportStatus(orderNo, 'not_exported')
            await orderApi.updateOrderStatus(orderNo, 'failed')
        }

        res.status(200).send({})
    } catch (err) {
        console.log('Webhook Error', err.message)
        res.status(400).send(`Webhook Error: ${err.message}`)
        return
    }
}
