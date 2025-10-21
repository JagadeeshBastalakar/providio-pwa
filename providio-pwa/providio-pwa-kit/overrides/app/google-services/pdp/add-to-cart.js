import {eventLayerData} from '../layers'

export const addToCart = async (
    selectedProduct,
    variant,
    gaMeasurementID,
    gtmID,
    addEvent,
    addLayer
) => {
    const productObj = {
        item_id: variant.productId,
        item_name: selectedProduct?.product.name,
        affiliation: 'Google',
        item_brand: '',
        item_category: '',
        price: variant.price,
        quantity: selectedProduct.quantity,
        item_variant: selectedProduct.product?.c_color,
        item_list_id: 'pdp',
        item_list_name: 'PDP'
    }
    const params = {
        currency: selectedProduct.product.currency,
        value: selectedProduct.product.price,
        items: [productObj]
    }
    const event = 'add_to_cart'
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
