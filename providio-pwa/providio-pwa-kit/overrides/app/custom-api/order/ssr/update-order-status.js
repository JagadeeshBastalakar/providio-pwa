import {HandleOrder} from '../handle-order'

export default async function (req, res) {
    const {orderNo, paypalOrderID, authorizedID, paymentInstrumentId, isPaypalPaymentSelected} =
        req.body
    const orderApi = new HandleOrder()

    try {
        await orderApi.updateOrderConfirmationStatus(orderNo, 'confirmed')
        await orderApi.updateOrderExportStatus(orderNo, 'ready')
        await orderApi.updateOrderStatus(orderNo, 'new')
        await orderApi.updatePaypalOrderPaymentTransaction({
            orderNo,
            paypalOrderID,
            authorizedID,
            paymentInstrumentId,
            isPaypalPaymentSelected
        })

        res.status(200).send({
            status: 'success'
        })
    } catch (error) {
        res.status(400).send({error: error.message, status: 'fail'})
    }
}
