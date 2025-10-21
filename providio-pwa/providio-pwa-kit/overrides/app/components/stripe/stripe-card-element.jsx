/*
 * Copyright (c) 2022, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import React, {useState, useEffect} from 'react'
import PropTypes from 'prop-types'

// Hooks
import {useCurrentBasket} from '../../hooks/use-current-basket'

// Utilities
import {useShopperBasketsMutation} from '@salesforce/commerce-sdk-react'
import {camelCase} from '../../utils/stripe-utils'

// Stripe
import {CardElement, useElements, useStripe} from '@stripe/react-stripe-js'

const StripeCardElement = ({setIsFormValid, SetCardDetails}) => {
    const {data: basket} = useCurrentBasket()
    const {mutateAsync: updateBasket} = useShopperBasketsMutation('updateBasket')
    const stripe = useStripe()
    const elements = useElements()

    const maskedDigits = '************'
    const [cardElementValidity, setCardElementValidity] = useState(false)

    // create stripe Payment Method and fetch the card details
    const createStripePaymentMthod = async () => {
        await stripe
            .createPaymentMethod({
                type: 'card',
                card: elements.getElement(CardElement)
            })
            .then(function (result) {
                console.log('createStripePaymentMthodResult', result)
                const pmObject = result?.paymentMethod
                if (pmObject) {
                    const cardObj = {}
                    cardObj.brand = camelCase(pmObject?.card?.brand)
                    cardObj.expMonth = pmObject?.card?.exp_month
                    cardObj.expYear = pmObject?.card?.exp_year
                    cardObj.maskedNumber = maskedDigits + pmObject?.card?.last4
                    cardObj.pmid = pmObject?.id
                    SetCardDetails(cardObj)
                    // update basket with custom fields in checkout & don't Update basket when we are in account page because we may and may not have basket when we are in my account page.
                    if (!location.pathname.includes('/account/payment')) {
                        return updateBasket({
                            parameters: {basketId: basket?.basketId},
                            body: {
                                c_stripePaymentMethodID: pmObject?.id
                            }
                        })
                    }
                } else {
                    throw new Error(
                        'Could not able to create and save the card details',
                        result?.error
                    )
                }
            })
    }

    useEffect(() => {
        setIsFormValid(!!cardElementValidity)
    }, [cardElementValidity])

    useEffect(() => {
        if (elements) {
            const cardElement = elements ? elements.getElement('card') : null
            if (cardElement) {
                cardElement.on('ready', () => {
                    cardElement.on('change', async function (event) {
                        if (event.complete) {
                            // create paymentMethod and save the card details to use in payment transaction
                            createStripePaymentMthod()
                            setCardElementValidity(event.complete)
                        }
                        setIsFormValid(event.complete)
                    })
                })
            }
        }
    }, [elements])

    const cardOptions = {
        style: {
            base: {
                backgroundColor: 'white'
            },
            invalid: {
                iconColor: 'red',
                color: 'red'
            }
        }
    }

    return <CardElement options={cardOptions} />
}

StripeCardElement.propTypes = {
    setIsFormValid: PropTypes.func,
    SetCardDetails: PropTypes.func
}

export default StripeCardElement
