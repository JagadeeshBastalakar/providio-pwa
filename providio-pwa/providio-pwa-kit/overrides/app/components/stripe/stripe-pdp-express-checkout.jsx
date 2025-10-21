import React, {useEffect, useState} from 'react'
import PropTypes from 'prop-types'
// ui
import {Box, Text} from '@salesforce/retail-react-app/app/components/shared/ui'
// hooks
import useMultiSite from '@salesforce/retail-react-app/app/hooks/use-multi-site'
import {useCurrentCustomer} from '@salesforce/retail-react-app/app/hooks/use-current-customer'
import {useCurrency} from '@salesforce/retail-react-app/app/hooks'
import LoadingSpinner from '@salesforce/retail-react-app/app/components/loading-spinner'
import useNavigation from '@salesforce/retail-react-app/app/hooks/use-navigation'
import logger from '@salesforce/retail-react-app/app/utils/logger-instance'
import {useAppOrigin} from '@salesforce/retail-react-app/app/hooks/use-app-origin'
import {
    useAccessToken,
    useShopperCustomersMutation,
    useShopperBasketsMutation
} from '@salesforce/commerce-sdk-react'
// stripe
import {ExpressCheckoutElement, useStripe, useElements} from '@stripe/react-stripe-js'
import {
    formatAddress,
    formatName,
    getOrderSummaryItems,
    getShippingOptions,
    handleBillingAddress,
    handleShipmentDetails,
    handleShippingRateChange,
    priceRoudOff
} from '../../utils/stripe-utils'
import GetStripePaymentIntent from '../../custom-api/payment-methods/stripe/get-payment-intent'
import {deleteTempBasket} from '../../custom-api/basket/delete-temp-basket'
import {getTempBasket} from '../../custom-api/basket/get-temp-basket'
import {getShippingMethodsForShipment} from '../../custom-api/basket/get-shipping-methods-for-shippment'
// site preference
import {useSiteCustomPreferences} from '../../hooks/use-site-custom-preferences'

const StripePDPExpressCheckout = (props) => {
    const {site, buildUrl} = useMultiSite()
    const {currency} = useCurrency()
    const navigate = useNavigation()
    const appOrigin = useAppOrigin()
    const {getTokenWhenReady} = useAccessToken()
    const {data: customer} = useCurrentCustomer()
    const {variant, product, quantity, priceData} = props
    const updateCustomerMutation = useShopperCustomersMutation('updateCustomer')
    const {mutateAsync: UpdateShipmentForBasket} =
        useShopperBasketsMutation('updateShipmentForBasket')
    const {mutateAsync: updateBillingAddressForBasket} = useShopperBasketsMutation(
        'updateBillingAddressForBasket'
    )
    const {mutateAsync: updateCustomerForBasket} =
        useShopperBasketsMutation('updateCustomerForBasket')
    const {mutateAsync: updateBasket} = useShopperBasketsMutation('updateBasket')
    const stripe = useStripe()
    const elements = useElements()

    const [authToken, setAuthToken] = useState()
    const [tempBasket, setTempBasket] = useState()
    const [Loading, setLoading] = useState(false)
    const [errorMessage, setErrorMessage] = useState()
    const {getcustomPreferencevalue} = useSiteCustomPreferences()
    const payments = getcustomPreferencevalue('pwaPaymentsOnPDP')
    const PaymentMethodsOrder = payments.filter((method) => method !== 'buyNow')
    const paymentMethods = {}
    PaymentMethodsOrder.forEach((method) => {
        paymentMethods[method] = 'auto'
    })
    useEffect(() => {
        const getToken = async () => {
            const token = await getTokenWhenReady()
            setAuthToken(token)
        }

        getToken()
    }, [])

    // executes when user clicks on express cta
    const onClick = async ({resolve, reject}) => {
        // create temp basket
        setLoading(true)
        try {
            const options = {
                shippingAddressRequired: true,
                allowedShippingCountries: ['US'],
                emailRequired: true,
                phoneNumberRequired: true,
                shippingRates: [
                    {
                        id: '001',
                        displayName: 'Ground',
                        amount: priceRoudOff(5.99)
                    }
                ]
            }
            setLoading(false)
            resolve(options)
        } catch (error) {
            setLoading(false)
            logger.error('stripe pdp express checkout', {
                namespace: 'stripe.pdp.expresschekcout.onClick',
                additionalProperties: {error: error.message}
            })
            reject()
        }
    }

    // executes on loading and when user switches shipping address
    const onShippingAddressChange = async ({resolve, reject, address}) => {
        try {
            setLoading(true)
            const productId = product?.type?.bundle ? product.id : variant?.productId
            const currentBasket = await getTempBasket(authToken, productId, quantity)
            const shipmentId = currentBasket?.shipments[0]?.shipmentId
            const shippingOptions = await getShippingMethodsForShipment(
                authToken,
                currentBasket?.basketId,
                shipmentId
            )
            const shippingMethodId = shippingOptions?.defaultShippingMethodId
            // udpate shipping address
            const shippingAddress = await formatAddress(address)
            const updateAddressResult = await handleShipmentDetails(
                currentBasket,
                shippingAddress,
                shipmentId,
                shippingMethodId,
                UpdateShipmentForBasket
            )
            setTempBasket(updateAddressResult)
            const orderTotal = updateAddressResult?.orderTotal
            elements.update({amount: priceRoudOff(orderTotal)})
            resolve({
                lineItems: await getOrderSummaryItems(updateAddressResult),
                shippingRates: await getShippingOptions(shippingOptions)
            })
            setLoading(false)
        } catch (error) {
            logger.error('stripe PDP express checkout', {
                namespace: 'stripe.pdp.expresschekcout.onShippingAddressChange',
                additionalProperties: {error: error.message}
            })
            setLoading(false)
            reject()
        }
    }

    // executed when we change shipping methods
    const onShippingRateChange = async ({resolve, reject, shippingRate}) => {
        try {
            setLoading(true)
            const updateShippingRateResult = await handleShippingRateChange(
                authToken,
                site,
                shippingRate,
                tempBasket
            )
            setTempBasket(updateShippingRateResult?.basket)
            const orderTotal = updateShippingRateResult?.basket?.orderTotal
            elements.update({amount: priceRoudOff(orderTotal)})
            setLoading(false)
            resolve({
                lineItems: await getOrderSummaryItems(updateShippingRateResult?.basket)
            })
        } catch (error) {
            logger.error('stripe PDP express checkout', {
                namespace: 'stripe.pdp.expresschekcout.onShippingRateChange',
                additionalProperties: {error: error.message}
            })
            reject()
        }
    }

    // it will exeute when user click on pay cta on express checkout modal
    const onConfirm = async (event) => {
        console.log(event)
        if (!stripe) {
            return
        }

        const {error: submitError} = await elements.submit()
        if (submitError) {
            setErrorMessage(submitError.message)
            return
        }

        setLoading(true)
        localStorage.setItem('eventType', event?.elementType)
        try {
            // create payment intent
            const paymentIntentResult = await GetStripePaymentIntent(
                tempBasket,
                customer,
                updateCustomerMutation,
                currency,
                site
            )
            if (paymentIntentResult?.error) {
                setErrorMessage(paymentIntentResult?.error)
                return
            }

            // authorisation
            const {error, paymentIntent} = await stripe.confirmPayment({
                elements,
                clientSecret: paymentIntentResult?.paymentIntent?.client_secret,
                confirmParams: {
                    return_url: `${appOrigin}${buildUrl('/checkout/stripe-confirm')}`
                },
                redirect: 'if_required'
            })

            if (!error) {
                sessionStorage.setItem('isPdpExpressCheckout', true)
                // update billing addres and customer email
                const payerPhone = event?.billingDetails?.phone
                const payerName = event?.billingDetails?.name
                const payerEmail = event?.billingDetails?.email
                const name = await formatName(payerName)
                const billingAddObj = await formatAddress(event?.billingDetails?.address)
                billingAddObj.firstName = name?.firstName
                billingAddObj.lastName = name?.lastName
                billingAddObj.phone = payerPhone
                const updatedBasket = await handleBillingAddress(
                    tempBasket,
                    billingAddObj,
                    updateBillingAddressForBasket
                )

                await updateBasket({
                    parameters: {basketId: updatedBasket?.basketId},
                    body: {
                        c_stripePaymentMethodID: event?.expressPaymentType,
                        c_stripePaymentIntentID: paymentIntent?.id,
                        c_isExpressCheckout: true,
                        c_pwaOrder: true
                    }
                })
                // upate user email to basket
                await updateCustomerForBasket({
                    parameters: {basketId: tempBasket?.basketId},
                    body: {
                        email: payerEmail
                    }
                })

                navigate(`/checkout/stripe-confirm?payment_intent=${paymentIntent?.id}`)
            } else {
                setErrorMessage(error.message)
            }

            setLoading(false)
        } catch (error) {
            setLoading(false)
            logger.error('stripe PDP express checkout', {
                namespace: 'stripe.pdp.expresschekcout.onConfirm',
                additionalProperties: {error: error.message}
            })
            setErrorMessage(
                'For technical reasons, your request could not be handled properly at this time. We apologize for any inconvenience.'
            )
        }
    }

    const onCancel = async () => {
        try {
            setLoading(true)
            // delete temp basket
            await deleteTempBasket(getTokenWhenReady, tempBasket)
            // update element
            elements.update({amount: priceRoudOff(priceData?.currentPrice)})
            window.location.reload()
            setLoading(false)
        } catch (error) {
            setLoading(false)
            logger.error('stripe PDP express checkout', {
                namespace: 'stripe.pdp.expresschekcout.onCancel',
                additionalProperties: {error: error.message}
            })
        }
    }

    const elementOptions = {
        paymentMethods: paymentMethods,
        paymentMethodOrder: PaymentMethodsOrder
    }

    return (
        <Box key="cart-button" width="100%" marginBottom={4}>
            <ExpressCheckoutElement
                options={elementOptions}
                onClick={onClick}
                onShippingAddressChange={onShippingAddressChange}
                onShippingRateChange={onShippingRateChange}
                onConfirm={onConfirm}
                onCancel={onCancel}
            />
            {Loading && <LoadingSpinner />}
            {errorMessage && <Text color={'red'}>{errorMessage}</Text>}
        </Box>
    )
}

StripePDPExpressCheckout.propTypes = {
    variant: PropTypes.object,
    product: PropTypes.object,
    quantity: PropTypes.number,
    priceData: PropTypes.any
}
export default StripePDPExpressCheckout
