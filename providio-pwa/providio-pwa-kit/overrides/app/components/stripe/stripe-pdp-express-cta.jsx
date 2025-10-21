import React, {useEffect, useState, Fragment} from 'react'
import PropTypes from 'prop-types'

// hooks
import {useCurrency} from '@salesforce/retail-react-app/app/hooks'

// stripe
import {Elements} from '@stripe/react-stripe-js'
import {priceRoudOff} from '../../utils/stripe-utils'
import GetStripePromise from '../../custom-api/payment-methods/stripe/get-stripe-promise'
import StripePDPExpressCheckout from './stripe-pdp-express-checkout'

const StripePDPExpressCta = (props) => {
    const {variant, product, quantity, stripeEnabled, priceData} = props
    const {currency} = useCurrency()

    const [stripePromise, setStripePromise] = useState()

    useEffect(() => {
        const stripeApiCall = async () => {
            // get stripe promise
            const stripePromiseResult = await GetStripePromise()
            setStripePromise(stripePromiseResult)
        }
        stripeApiCall()
    }, [stripeEnabled])

    // options used to mount stripe epxress CTA
    const options = {
        mode: 'payment',
        amount: priceRoudOff(priceData?.currentPrice),
        currency: currency.toString().toLowerCase()
    }

    return (
        <Fragment>
            {stripePromise && (
                <Elements stripe={stripePromise} options={options}>
                    <StripePDPExpressCheckout
                        variant={variant}
                        product={product}
                        quantity={quantity}
                        priceData={priceData}
                    />
                </Elements>
            )}
        </Fragment>
    )
}

StripePDPExpressCta.propTypes = {
    product: PropTypes.object,
    variant: PropTypes.object,
    quantity: PropTypes.number,
    priceData: PropTypes.any,
    stripeEnabled: PropTypes.any
}

export default StripePDPExpressCta
