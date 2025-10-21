import {gsGetItems} from '../gs-get-items'
import {eventLayerData} from '../layers'

export const beginCheckout = async (basket, site, gaMeasurementID, gtmID, addEvent, addLayer) => {
    const items = await gsGetItems(basket, site)
    const params = {
        currency: basket?.currency,
        value: basket?.orderTotal,
        items: items
    }
    const event = 'begin_checkout'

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
