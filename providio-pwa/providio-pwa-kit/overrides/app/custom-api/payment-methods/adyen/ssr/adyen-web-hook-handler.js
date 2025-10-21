/* eslint-disable @typescript-eslint/no-var-requires */
// const {hmacValidator} = require('@adyen/api-library')
const {HandleOrder} = require('../../../order/handle-order')

const adyenWebHookHandler = async (req, res, next) => {
    try {
        // validate authentication (intentionally kept this code in comment)
        /* if (!req.headers.authorization) {
            res.status(401).send({
                error: true,
                message: 'Invalid User'
            })
        }
        const authHeader = req.headers.authorization.split(' ')[1]
        const decodedAuth = Buffer.from(authHeader, 'base64').toString()
        if (
            !decodedAuth.includes(':') ||
            !(decodedAuth.split(':')[0] == process.env.RefArch_ADYEN_WEBHOOK_USER) ||
            !(decodedAuth.split(':')[1] == process.env.RefArch_ADYEN_WEBHOOK_PASSWORD)
        ) {
            return res.status(401).send({
                error: true,
                message: 'Authentication Failed'
            })
        } */

        // HMAC validation (intentionally kept this code in comment)
        /* const validator = new hmacValidator()
        const hmacKey = process.env.RefArch_ADYEN_HMAC_KEY
        if (!validator.validateHMAC(event, hmacKey)) {
            return res.status(401).send('Invalid HMAC signature')
        } */

        // notifications from adyen request
        const orderApi = new HandleOrder()
        const notifications = req.body.notificationItems[0]
        const event = notifications.NotificationRequestItem

        // handle auth call and update order object
        const orderNo = event?.merchantReference
        console.log('event is = ', event.success)
        if (event.eventCode === 'AUTHORISATION' && event.success === 'true') {
            await orderApi.updateOrderConfirmationStatus(orderNo, 'confirmed')
            await orderApi.updateOrderExportStatus(orderNo, 'ready')
            await orderApi.updateOrderStatus(orderNo, 'new')
            await orderApi.updateOrderPaymentTransaction(orderNo, event)
        } else {
            await orderApi.updateOrderConfirmationStatus(orderNo, 'not_confirmed')
            await orderApi.updateOrderExportStatus(orderNo, 'not_exported')
            await orderApi.updateOrderStatus(orderNo, 'failed')
        }

        res.status(200).send('[accepted]')
    } catch (error) {
        res.status(500).send({
            error: true,
            message: `Exception occured is = ${error}`
        })
    }

    return next()
}

module.exports = adyenWebHookHandler
