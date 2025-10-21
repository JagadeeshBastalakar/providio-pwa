import React, {useEffect, useState} from 'react'
import PropTypes from 'prop-types'

import {
    useShopperCustomersMutation,
    usePaymentMethodsForBasket
} from '@salesforce/commerce-sdk-react'
import GetStripePromise from '../../custom-api/payment-methods/stripe/get-stripe-promise'

/**
 * Stripe checkout payment provider
 * @type {React.Context<unknown>}
 */
export const StripeCheckoutContext = React.createContext()
export const StripeCheckoutProvider = ({
    children,
    basket,
    navigate,
    locale,
    site,
    currency,
    buildUrl
}) => {
    const updateCustomerMutation = useShopperCustomersMutation('updateCustomer')
    const {data: paymentMethods} = usePaymentMethodsForBasket({
        parameters: {
            basketId: basket?.basketId
        }
    })

    const [stripePromise, setStripePromise] = useState('')

    useEffect(() => {
        const fetchStripePromise = async () => {
            const result = await GetStripePromise()
            setStripePromise(result)
        }
        if (paymentMethods) {
            fetchStripePromise()
        }
    }, [paymentMethods])

    const value = {
        stripePromise,
        locale,
        basket,
        navigate,
        currency,
        updateCustomerMutation,
        site,
        buildUrl
    }

    return <StripeCheckoutContext.Provider value={value}>{children}</StripeCheckoutContext.Provider>
}

StripeCheckoutProvider.propTypes = {
    children: PropTypes.node.isRequired,
    basket: PropTypes.any,
    navigate: PropTypes.any,
    locale: PropTypes.any,
    site: PropTypes.any,
    currency: PropTypes.any,
    buildUrl: PropTypes.any
}
