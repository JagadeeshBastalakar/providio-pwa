import React from 'react'
import {StripeExpressCheckoutContext} from '../components/contexts/stripe-express-chekout-context'

/**
 * A hook for managing checkout state and actions
 * @returns {Object} Checkout data and actions
 */
const useStripeExpressCheckout = () => {
    return React.useContext(StripeExpressCheckoutContext)
}

export default useStripeExpressCheckout
