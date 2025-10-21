import {eventLayerData} from './layers'

/**
 * this is used to trigger page view event of google analytics
 * @param {tritle} title
 * @param {pageView} pageView
 */
export const gsPageView = async (title, pathname, gaMeasurementID, gtmID, addEvent, addLayer) => {
    const pageViewObject = {
        hitType: 'pageview',
        page: pathname,
        title: title
    }
    const event = 'pageview'
    // ga4 event
    if (gaMeasurementID) {
        const viewItem = {
            gaMeasurementID: gaMeasurementID,
            eventName: event,
            pageViewObject
        }
        await addEvent(eventLayerData.bind(this, viewItem))
    }

    // gtm event
    if (gtmID) {
        const dataLayer = {
            event: event,
            ecommerce: {
                pageViewObject
            }
        }
        const gtmViewItem = {
            gtmID,
            dataLayerObj: dataLayer
        }
        await addLayer(eventLayerData.bind(this, gtmViewItem))
    }
}
