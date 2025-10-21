import {eventLayerData} from '../layers'

export const removeItem = async (
    product,
    basket,
    site,
    gaMeasurementID,
    gtmID,
    addEvent,
    addLayer
) => {
    const productObject = {
        item_id: product.productId,
        item_name: product.productName,
        affiliation: site.id,
        price: product.price,
        item_brand: '',
        item_variant: product.c_refinementColor,
        quantity: product.quantity,
        discount: product.priceAfterItemDiscount
    }
    const params = {
        currency: basket?.currency,
        value: basket?.orderTotal,
        items: [productObject]
    }
    const event = 'remove_from_cart'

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
            datalayerObj: dataLayer
        }
        await addLayer(eventLayerData.bind(this, gtmViewItem))
    }
}
