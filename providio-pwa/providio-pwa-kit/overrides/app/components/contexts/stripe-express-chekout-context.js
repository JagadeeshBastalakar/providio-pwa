import React from 'react'
import PropTypes from 'prop-types'

import {
    useShopperCustomersMutation,
    useShopperBasketsMutation
} from '@salesforce/commerce-sdk-react'

/**
 * Stripe express checkout payment provider
 * @type {React.Context<unknown>}
 */
export const StripeExpressCheckoutContext = React.createContext()
export const StripeExpressCheckoutProvider = ({
    children,
    navigate,
    site,
    currency,
    buildUrl,
    authToken,
    shippingMethods
}) => {
    const updateCustomerMutation = useShopperCustomersMutation('updateCustomer')
    const {mutateAsync: updateShippingAddressForShipment} = useShopperBasketsMutation(
        'updateShippingAddressForShipment'
    )
    const {mutateAsync: updateBillingAddressForBasket} = useShopperBasketsMutation(
        'updateBillingAddressForBasket'
    )
    const {mutateAsync: updateCustomerForBasket} =
        useShopperBasketsMutation('updateCustomerForBasket')

    const value = {
        shippingMethods,
        updateCustomerForBasket,
        updateShippingAddressForShipment,
        updateBillingAddressForBasket,
        site,
        buildUrl,
        authToken,
        navigate,
        updateCustomerMutation,
        currency
    }

    return (
        <StripeExpressCheckoutContext.Provider value={value}>
            {children}
        </StripeExpressCheckoutContext.Provider>
    )
}

StripeExpressCheckoutProvider.propTypes = {
    children: PropTypes.node.isRequired,
    navigate: PropTypes.any,
    locale: PropTypes.any,
    site: PropTypes.any,
    currency: PropTypes.any,
    buildUrl: PropTypes.any,
    authToken: PropTypes.any,
    shippingMethods: PropTypes.any
}
