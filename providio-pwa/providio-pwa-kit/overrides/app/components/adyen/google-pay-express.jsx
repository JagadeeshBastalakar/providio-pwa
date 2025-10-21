/* eslint-disable no-async-promise-executor */
/*
 * Copyright (c) 2023, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React, {useEffect, useState, useRef, Fragment} from 'react'
import {Flex, Spinner} from '@salesforce/retail-react-app/app/components/shared/ui'
import PropTypes from 'prop-types'

import logger from '@salesforce/retail-react-app/app/utils/logger-instance'
import LoadingSpinner from '@salesforce/retail-react-app/app/components/loading-spinner'

import {useAdyenExpressCheckout} from '@adyen/adyen-salesforce-pwa'
import AdyenCheckout from '@adyen/adyen-web'
import {AdyenPaymentsService} from '../../custom-api/payment-methods/adyen/services/payment-service'
import {AdyenShippingMethodsService} from '../../custom-api/payment-methods/adyen/services/shipping-method-service'

export const getGooglePayPaymentMethodConfig = (paymentMethodsResponse) => {
    const googlePayPaymentMethod = paymentMethodsResponse?.paymentMethods?.find(
        (pm) => pm.type === 'googlepay'
    )
    return googlePayPaymentMethod?.configuration || null
}

export const getCustomerShippingDetails = (shippingContact, firstName, lastName, email) => {
    return {
        deliveryAddress: {
            city: shippingContact?.locality,
            country: shippingContact?.countryCode,
            houseNumberOrName:
                shippingContact?.addressLines?.length > 1 ? shippingContact.addressLines[1] : '',
            postalCode: shippingContact?.postalCode,
            stateOrProvince: shippingContact?.administrativeArea,
            street: shippingContact?.address1
        },
        profile: {
            firstName: firstName,
            lastName: lastName,
            email: email,
            phone: shippingContact?.phoneNumber
        }
    }
}

export const getCustomerBillingDetails = (billingContact, shippingContact) => {
    return {
        billingAddress: {
            city: billingContact?.locality || shippingContact?.locality,
            country: billingContact?.countryCode,
            houseNumberOrName:
                billingContact?.addressLines?.length > 1
                    ? billingContact?.addressLines[1]
                    : shippingContact?.address1,
            postalCode: billingContact?.postalCode,
            stateOrProvince:
                billingContact?.administrativeArea || shippingContact?.administrativeArea,
            street: billingContact?.addressLines?.[0] || shippingContact?.address1
        }
    }
}

export const getShippingMethods = (shippingMethods, basket) => {
    const shippingMethodsObj = {}
    const shippingOptions = []
    shippingMethods?.forEach((shippingMethod) => {
        shippingOptions.push({
            id: shippingMethod.id,
            label: `${shippingMethod.price}: ${shippingMethod.name}`,
            description: shippingMethod.description
        })
    })

    shippingMethodsObj.defaultSelectedOptionId = basket.shipments[0].shippingMethod?.id
    shippingMethodsObj.shippingOptions = shippingOptions
    return shippingMethodsObj
}

export const getTrasnsactionsInfo = (basket, locale) => {
    const transactionInfoObj = {
        displayItems: [
            {
                label: 'Subtotal',
                type: 'SUBTOTAL',
                price: `${basket?.productTotal}`
            },
            {
                label: 'Tax',
                type: 'TAX',
                price: `${basket?.taxTotal}`
            }
        ],
        countryCode: locale?.id.split('-')[1],
        currencyCode: basket?.currency,
        totalPriceStatus: 'FINAL',
        totalPrice: `${basket?.orderTotal}`,
        totalPriceLabel: 'Total'
    }

    return transactionInfoObj
}

export const getGooglePayButtonConfig = (
    authToken,
    site,
    basket,
    shippingMethods,
    goolePayConfig,
    navigate,
    locale,
    fetchShippingMethods,
    setLoading
) => {
    const buttonConfig = {
        showPayButton: true,
        isExpress: true,
        configuration: goolePayConfig,
        amount: {
            value: Math.round(basket.orderTotal * Math.pow(10, 2)),
            currency: basket.currency
        },
        callbackIntents: ['SHIPPING_ADDRESS', 'SHIPPING_OPTION'],
        emailRequired: true,
        shippingAddressRequired: true,
        shippingAddressParameters: {
            allowedCountryCodes: [],
            phoneNumberRequired: true
        },
        shippingOptionRequired: true,
        shippingOptionParameters: getShippingMethods(shippingMethods, basket),
        transactionInfo: getTrasnsactionsInfo(basket, locale),
        billingAddressRequired: true,
        billingAddressParameters: {
            phoneNumberRequired: true,
            format: 'MIN'
        },
        paymentDataCallbacks: {
            onPaymentDataChanged(intermediatePaymentData) {
                console.log('intermediatePaymentData', intermediatePaymentData)
                return new Promise(async (resolve) => {
                    const {callbackTrigger, shippingAddress, shippingOptionData} =
                        intermediatePaymentData
                    /* const adyenShippingAddressService = new AdyenShippingAddressService(
                        authToken,
                        site
                    ) */
                    const adyenShippingMethodsService = new AdyenShippingMethodsService(
                        authToken,
                        site
                    )
                    const paymentDataRequestUpdate = {}

                    // If it initializes or changes the shipping address, calculate the shipping options and transaction info.
                    if (
                        callbackTrigger === 'SHIPPING_ADDRESS' ||
                        callbackTrigger === 'INITIALIZE'
                    ) {
                        // Validate the country/region and address selection.
                        if (shippingAddress.countryCode !== 'US') {
                            paymentDataRequestUpdate.error = {
                                reason: 'SHIPPING_ADDRESS_UNSERVICEABLE',
                                message: 'Cannot ship to the selected address',
                                intent: 'SHIPPING_ADDRESS'
                            }
                        }

                        // get new shipping methods based on new shipping address
                        const newShippingMethods = await fetchShippingMethods(
                            basket?.basketId,
                            site,
                            authToken
                        )
                        paymentDataRequestUpdate.newShippingOptionParameters = getShippingMethods(
                            newShippingMethods?.applicableShippingMethods,
                            basket
                        )
                        paymentDataRequestUpdate.newTransactionInfo = getTrasnsactionsInfo(
                            basket,
                            locale
                        )
                    }

                    // If SHIPPING_OPTION changes, calculate the new shipping amount.
                    if (callbackTrigger === 'SHIPPING_OPTION') {
                        const response = await adyenShippingMethodsService.updateShippingMethod(
                            shippingOptionData?.id,
                            basket?.basketId
                        )
                        paymentDataRequestUpdate.newTransactionInfo = getTrasnsactionsInfo(
                            response,
                            locale
                        )
                    }

                    resolve(paymentDataRequestUpdate)
                })
            }
        },
        onAuthorized: async (paymentData) => {
            setLoading(true)
            console.log(paymentData)
            try {
                const {paymentMethodData, shippingAddress, email} = paymentData
                const billingAddress = paymentMethodData?.info?.billingAddress
                const payerName = billingAddress?.name
                let firstName, lastName
                if (payerName) {
                    const payerNameSplit = payerName.split(' ')
                    if (payerNameSplit?.length > 1) {
                        firstName = payerNameSplit[0]
                        lastName = payerNameSplit[1]
                    }
                }

                const state = {
                    data: {
                        paymentType: 'express',
                        paymentMethod: {
                            type: 'googlepay',
                            googlePayToken: paymentMethodData?.tokenizationData?.token
                        },
                        ...getCustomerBillingDetails(billingAddress, shippingAddress),
                        ...getCustomerShippingDetails(shippingAddress, firstName, lastName, email)
                    }
                }

                const adyenPaymentService = new AdyenPaymentsService(authToken, site)
                const paymentsResponse = await adyenPaymentService.submitPayment(
                    {
                        ...state.data,
                        origin: state.data.origin ? state.data.origin : window.location.origin
                    },
                    basket?.basketId,
                    basket?.customerInfo?.customerId
                )
                if (paymentsResponse?.isFinal && paymentsResponse?.isSuccessful) {
                    navigate(`/checkout/confirmation/${paymentsResponse?.merchantReference}`)
                    setLoading(false)
                }
            } catch (error) {
                setLoading(false)
                logger.error('googlePay Express exception occured', {
                    namespace: 'useActiveData.sendViewProduct',
                    additionalProperties: {error: error.message}
                })
            }
        },
        onSubmit: () => {}
    }
    return buttonConfig
}

/**
 * handle google pay express checkout
 */
const GooglePayExpressComponent = (props) => {
    const {
        adyenEnvironment,
        adyenPaymentMethods,
        basket,
        locale,
        site,
        authToken,
        navigate,
        shippingMethods,
        fetchShippingMethods
    } = useAdyenExpressCheckout()
    const paymentContainer = useRef(null)
    const [Loading, setLoading] = useState(false)

    useEffect(() => {
        const createCheckout = async () => {
            try {
                const checkout = await AdyenCheckout({
                    environment: adyenEnvironment?.ADYEN_ENVIRONMENT,
                    clientKey: adyenEnvironment?.ADYEN_CLIENT_KEY,
                    locale: locale.id,
                    analytics: {
                        analyticsData: {
                            applicationInfo: adyenPaymentMethods?.applicationInfo
                        }
                    }
                })
                const googlePayPaymentMethodConfig =
                    getGooglePayPaymentMethodConfig(adyenPaymentMethods)
                const googlePayButtonConfig = getGooglePayButtonConfig(
                    authToken,
                    site,
                    basket,
                    shippingMethods?.applicableShippingMethods,
                    googlePayPaymentMethodConfig,
                    navigate,
                    locale,
                    fetchShippingMethods,
                    setLoading
                )
                const googlePayButton = await checkout.create('googlepay', googlePayButtonConfig)
                const isGooglePayButtonAvailable = await googlePayButton.isAvailable()
                if (isGooglePayButtonAvailable) {
                    googlePayButton.mount(paymentContainer.current)
                }
            } catch (err) {
                console.log(err)
            }
        }
        if (
            adyenEnvironment &&
            adyenPaymentMethods &&
            basket &&
            shippingMethods &&
            paymentContainer.current
        ) {
            createCheckout()
        }
    }, [adyenEnvironment, adyenPaymentMethods, basket?.orderTotal])

    return (
        <Fragment>
            {props.showLoading && (
                <Flex align={'center'} justify={'center'}>
                    <Spinner size={'lg'} mt={4} />
                </Flex>
            )}
            {Loading && <LoadingSpinner />}
            <div ref={paymentContainer}></div>
        </Fragment>
    )
}

GooglePayExpressComponent.propTypes = {
    showLoading: PropTypes.bool,
    shippingMethods: PropTypes.array
}

export default GooglePayExpressComponent
