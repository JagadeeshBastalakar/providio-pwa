import {eventLayerData} from '../layers'

export const addToWishlist = async (
    selectedProduct,
    variant,
    quantity,
    gaMeasurementID,
    gtmID,
    addEvent,
    addLayer
) => {
    const productObj = {
        item_id: variant?.productId ? variant?.productId : selectedProduct.id,
        item_name: selectedProduct?.name,
        affiliation: 'Google',
        item_brand: '',
        item_category: '',
        price: variant?.price ? variant?.price : selectedProduct.price,
        quantity: quantity,
        item_variant: variant?.variationValues?.color ? variant?.variationValues?.color : 'master',
        item_list_id: 'pdp',
        item_list_name: 'PDP'
    }
    const params = {
        currency: selectedProduct.currency,
        value: variant?.price ? variant?.price : selectedProduct.price,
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
