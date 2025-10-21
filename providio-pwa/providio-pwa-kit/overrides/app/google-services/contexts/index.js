/*
 * Copyright (c) 2023, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import React from 'react'
import PropTypes from 'prop-types'
import {useSiteCustomPreferences} from '../../hooks/use-site-custom-preferences'

export const GoogleServicesContext = React.createContext()
export const GoogleServicesProvider = ({googleServices, children}) => {
    const {getcustomPreferencevalue} = useSiteCustomPreferences()
    var pwaGA4 = getcustomPreferencevalue('pwaGA4')
    var pwaGTM = getcustomPreferencevalue('pwaGTM')
    try {
        pwaGTM = JSON.parse(pwaGTM)
        pwaGA4 = JSON.parse(pwaGA4)
    } catch (error) {
        console.log('Error while converting the json')
    }
    const gtmID = pwaGTM?.enableGtm && pwaGTM?.gtmId
    const gaMeasurementID = pwaGA4?.enableGA4 && pwaGA4?.ga4MeasurementID

    return (
        <GoogleServicesContext.Provider
            value={{
                googleServices,
                gaMeasurementID,
                gtmID
            }}
        >
            {children}
        </GoogleServicesContext.Provider>
    )
}

GoogleServicesProvider.propTypes = {
    children: PropTypes.node.isRequired,
    googleServices: PropTypes.object
}
