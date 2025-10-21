import React, {useState} from 'react'
import {Box, Text} from '@salesforce/retail-react-app/app/components/shared/ui'
// hooks
import {useCurrentBasket} from '../../hooks/use-current-basket'
import {useShopperBasketsMutation} from '@salesforce/commerce-sdk-react'
import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'
import logger from '@salesforce/retail-react-app/app/utils/logger-instance'
import {useCurrentCustomer} from '@salesforce/retail-react-app/app/hooks/use-current-customer'
// stripe
import {ExpressCheckoutElement, useStripe, useElements} from '@stripe/react-stripe-js'
import LoadingSpinner from '@salesforce/retail-react-app/app/components/loading-spinner'
import {
    formatAddress,
    getOrderSummaryItems,
    getShippingOptions,
    priceRoudOff,
    handleShippingAddressChange,
    handleShippingRateChange,
    handleBillingAddress,
    formatName
} from '../../utils/stripe-utils'
import useStripeExpressCheckout from '../../hooks/use-stripe-express-checkout'
import GetStripePaymentIntent from '../../custom-api/payment-methods/stripe/get-payment-intent'

// site preference
import {useSiteCustomPreferences} from '../../hooks/use-site-custom-preferences'

const StripeExpressCheckout = () => {
    const {data: basket} = useCurrentBasket()
    const appOrigin = getAppOrigin()
    const {data: customer} = useCurrentCustomer()
    const stripe = useStripe()
    const elements = useElements()
    const {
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
    } = useStripeExpressCheckout()
    const {mutateAsync: updateBasket} = useShopperBasketsMutation('updateBasket')

    const [errorMessage, setErrorMessage] = useState()
    const [Loading, setLoading] = useState(false)
    const {getcustomPreferencevalue} = useSiteCustomPreferences()
    const payments = getcustomPreferencevalue('pwaPaymentsOnCart')
    const paymentMethods = {}
    payments.forEach((method) => {
        paymentMethods[method] = 'auto'
    })

    // executes when user clicks on express cta
    const onClick = async ({resolve}) => {
        const options = {
            shippingAddressRequired: true,
            allowedShippingCountries: ['US'],
            emailRequired: true,
            phoneNumberRequired: true,
            shippingRates: await getShippingOptions(shippingMethods),
            lineItems: await getOrderSummaryItems(basket)
        }

        resolve(options)
    }
    // Helper function to check if gift certificate is in cart
    const containsGiftCertificate = (basket) => {
        return !!basket?.giftCertificateItems
    }

    // executes on loading and when user switches shipping address
    const onShippingAddressChange = async ({resolve, reject, address}) => {
        try {
            setLoading(true)
            // update shipping address
            const shippingAddress = await formatAddress(address)
            await handleShippingAddressChange(
                basket,
                shippingAddress,
                updateShippingAddressForShipment
            )
            const updateShippingRateResult = await handleShippingRateChange(
                authToken,
                site,
                shippingMethods?.applicableShippingMethods[0],
                basket
            )
            const orderTotal = updateShippingRateResult?.basket?.orderTotal
            elements.update({amount: priceRoudOff(orderTotal)})
            resolve({
                lineItems: await getOrderSummaryItems(updateShippingRateResult?.basket)
            })
            setLoading(false)
        } catch (error) {
            logger.error('stripe express checkout', {
                namespace: 'stripe.expresschekcout.onShippingAddressChange',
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
                basket
            )
            const orderTotal = updateShippingRateResult?.basket?.orderTotal
            elements.update({amount: priceRoudOff(orderTotal)})
            resolve({
                lineItems: await getOrderSummaryItems(updateShippingRateResult?.basket)
            })
            setLoading(false)
        } catch (error) {
            logger.error('stripe express checkout', {
                namespace: 'stripe.expresschekcout.onShippingRateChange',
                additionalProperties: {error: error.message}
            })
            reject()
        }
    }

    // it will exeute when user click on pay cta on express checkout modal
    const onConfirm = async (event) => {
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
            // create paymentIntnet
            const paymentIntentResult = await GetStripePaymentIntent(
                basket,
                customer,
                updateCustomerMutation,
                currency,
                site
            )

            if (paymentIntentResult?.error) {
                setErrorMessage(paymentIntentResult?.error)
                return
            }

            // authrisation
            const {error, paymentIntent} = await stripe.confirmPayment({
                elements,
                clientSecret: paymentIntentResult?.paymentIntent?.client_secret,
                confirmParams: {
                    return_url: `${appOrigin}${buildUrl('/checkout/stripe-confirm')}`
                },
                redirect: 'if_required'
            })

            if (!error) {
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
                    basket,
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
                    parameters: {basketId: basket?.basketId},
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
            logger.error('stripe express checkout', {
                namespace: 'stripe.expresschekcout.onConfirm',
                additionalProperties: {error: error.message}
            })
            setErrorMessage(
                'For technical reasons, your request could not be handled properly at this time. We apologize for any inconvenience.'
            )
        }
    }

    const elementOptions = {
        paymentMethods: paymentMethods,
        paymentMethodOrder: payments
    }
    return (
        <Box width={{base: '95%', md: '95%', lg: '95%', xl: '100%'}}>
            {!containsGiftCertificate(basket) && (
                <ExpressCheckoutElement
                    options={elementOptions}
                    onClick={onClick}
                    onShippingAddressChange={onShippingAddressChange}
                    onShippingRateChange={onShippingRateChange}
                    onConfirm={onConfirm}
                />
            )}
            {Loading && <LoadingSpinner />}
            {errorMessage && <Text color={'red'}>{errorMessage}</Text>}
        </Box>
    )
}

export default StripeExpressCheckout
