import {gsGetItems} from '../gs-get-items'
import {eventLayerData} from '../layers'

export const purchase = async (order, gaMeasurementID, gtmID, addEvent, addLayer) => {
    const items = await gsGetItems(order)
    const params = {
        currency: order?.currency,
        value: order?.orderTotal,
        transaction_id: order.orderNo,
        tax: order.taxTotal,
        shipping: order.shippingTotal,
        coupon: '',
        items: items
    }
    const event = 'purchase'

    // ga4 event
    if (gaMeasurementID) {
        const viewItem = {
            gaMeasurementID: gaMeasurementID,
            eventName: event,
            params
        }
        await addEvent(eventLayerData.bind(this, viewItem))
    }

    // gtm event
    if (gtmID) {
        const dataLayer = {
            event: event,
            ecommerce: {
                params
            }
        }
        const gtmViewItem = {
            gtmID,
            dataLayerObj: dataLayer
        }
        await addLayer(eventLayerData.bind(this, gtmViewItem))
    }
}
