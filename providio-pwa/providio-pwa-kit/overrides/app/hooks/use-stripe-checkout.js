import React from 'react'
import {StripeCheckoutContext} from '../components/contexts/stripe-checkout-context'

/**
 * A hook for managing checkout state and actions
 * @returns {Object} Checkout data and actions
 */
const useStripeCheckout = () => {
    return React.useContext(StripeCheckoutContext)
}

export default useStripeCheckout
