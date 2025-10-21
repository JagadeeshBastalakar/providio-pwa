import {eventLayerData} from '../layers'

export const addToWishlist = async (product, gaMeasurementID, gtmID, addEvent, addLayer) => {
    const productObj = {
        item_id: product?.productId,
        item_name: product?.productName,
        affiliation: 'Google',
        item_brand: '',
        item_category: '',
        price: product?.price,
        item_list_id: 'plp',
        item_list_name: 'PLP'
    }
    const params = {
        currency: product?.currency,
        value: product?.price,
        items: [productObj]
    }
    const event = 'add_to_wishlist'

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
