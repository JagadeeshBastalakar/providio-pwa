import {useEffect, useContext, useMemo} from 'react'
import {GoogleServicesContext} from '../contexts'
import {useCurrentCustomer} from '@salesforce/retail-react-app/app/hooks/use-current-customer'

export const useGoogleServices = () => {
    const googleServicesContext = useContext(GoogleServicesContext)
    if (googleServicesContext === undefined) {
        throw new Error('GoogleServicesAPI must be used within GoogleServicesProvider')
    }
    const {gaMeasurementID, gtmID} = googleServicesContext
    const {data: customer} = useCurrentCustomer()

    /**
     * Checks if window.gtag is ready and then initializes scripts
     *
     * @returns {void}
     */
    useEffect(() => {
        !googleServicesContext.googleServices._isReady &&
            (gaMeasurementID || gtmID) &&
            (() => {
                googleServicesContext.googleServices.initialize(gaMeasurementID, gtmID)
            })()
    }, [gaMeasurementID, gtmID])

    /**
     * Add event for GA4
     *
     * @param {object} data - Arguments
     * @param {function} builder - Dedicated builder function for the arguments
     * @returns {object} - sent object
     */
    const addEvent = async (args, builder) =>
        googleServicesContext.googleServices._isReady &&
        (await googleServicesContext.googleServices.addEvent(builder ? builder({...args}) : args))

    /**
     * Add event for GA4
     *
     * @param {object} data - Arguments
     * @param {function} builder - Dedicated builder function for the arguments
     * @returns {object} - sent object
     */
    const addLayer = async (args, builder) =>
        googleServicesContext.googleServices._isReady &&
        (await googleServicesContext.googleServices.addLayer(builder ? builder({...args}) : args))

    const self = useMemo(
        () => ({
            addEvent: addEvent.bind(this, {
                isGuest: customer.isGuest,
                customerId: customer.customerId,
                isRegistered: customer.isRegistered
            }),
            addLayer: addLayer.bind(this, {
                isGuest: customer.isGuest,
                customerId: customer.customerId,
                isRegistered: customer.isRegistered
            }),
            gaMeasurementID,
            gtmID
        }),
        [customer]
    )

    return self
}
