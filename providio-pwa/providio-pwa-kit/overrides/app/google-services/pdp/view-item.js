import {eventLayerData} from '../layers'

export const viewItem = async (product, gaMeasurementID, gtmID, addEvent, addLayer) => {
    const productData = {
        item_id: product?.id,
        item_name: product?.name,
        affiliation: 'RefArch',
        item_category: product?.primaryCategoryId,
        price: product?.price
    }
    try {
        const event = 'view_item'
        const params = {
            currency: product?.currency,
            value: product?.price,
            items: [productData]
        }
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
    } catch (error) {
        console.log('google service - viewItem : error is = ', error.message)
    }
}
