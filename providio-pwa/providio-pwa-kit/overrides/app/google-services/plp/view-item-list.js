import {eventLayerData} from '../layers'

export const viewItemList = async (
    productSearchResult,
    category,
    gaMeasurementID,
    gtmID,
    addEvent,
    addLayer
) => {
    const items = []
    productSearchResult?.hits?.forEach((item, index) => {
        const product = {
            item_id: item.productId,
            item_name: item.productName,
            affiliation: 'RefArch',
            price: item.price,
            index: index + 1,
            item_category: category?.id
        }
        items.push(product)
    })
    const itemListId = category?.id
    const itemListName = category?.name
    const event = 'view_item_list'

    try {
        // ga4 event
        if (gaMeasurementID) {
            const viewItemList = {
                gaMeasurementID: gaMeasurementID,
                eventName: event,
                params: {
                    item_list_id: itemListId,
                    item_list_name: itemListName,
                    items: items
                }
            }
            await addEvent(eventLayerData.bind(this, viewItemList))
        }

        // gtm event
        if (gtmID) {
            const dataLayer = {
                event: event,
                ecommerce: {
                    item_list_id: itemListId,
                    item_list_name: itemListName,
                    items: items
                }
            }
            const gtmViewItemList = {
                gtmID,
                dataLayerObj: dataLayer
            }
            await addLayer(eventLayerData.bind(this, gtmViewItemList))
        }
    } catch (error) {
        console.log('google service - viewItemList : error is = ', error.message)
    }
}
