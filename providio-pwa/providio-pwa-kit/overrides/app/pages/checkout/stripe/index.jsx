/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React, {useEffect, useState} from 'react'
import {useLocation} from 'react-router-dom'
import {FormattedMessage, useIntl} from 'react-intl'
import {
    Alert,
    AlertIcon,
    Box,
    Button,
    Container,
    Grid,
    GridItem,
    Stack,
    Skeleton
} from '@salesforce/retail-react-app/app/components/shared/ui'
import useNavigation from '@salesforce/retail-react-app/app/hooks/use-navigation'
import {CheckoutProvider, useCheckout} from '../util/checkout-context'
import useMultiSite from '@salesforce/retail-react-app/app/hooks/use-multi-site'
import {useCurrency} from '@salesforce/retail-react-app/app/hooks'
import ContactInfo from '../partials/contact-info'
import ShippingAddress from '../partials/shipping-address'
import ShippingOptions from '../partials/shipping-options'
import OrderSummary from '../../../components/order-summary'
import {useCurrentCustomer} from '@salesforce/retail-react-app/app/hooks/use-current-customer'
import {useCurrentBasket} from '../../../hooks/use-current-basket'
import {useAppOrigin} from '@salesforce/retail-react-app/app/hooks/use-app-origin'
import CheckoutSkeleton from '@salesforce/retail-react-app/app/pages/checkout/partials/checkout-skeleton'
import {
    useShopperOrdersMutation,
    useShopperBasketsMutation,
    useAccessToken
} from '@salesforce/commerce-sdk-react'
import UnavailableProductConfirmationModal from '../../../components/unavailable-product-confirmation-modal'
import {createGiftCertificate, redeemGiftCertificate} from '../../../utils/gift-certificate-utils'
import {
    API_ERROR_MESSAGE,
    TOAST_MESSAGE_REMOVED_ITEM_FROM_CART
} from '@salesforce/retail-react-app/app/constants'
import {useToast} from '@salesforce/retail-react-app/app/hooks/use-toast'
import LoadingSpinner from '@salesforce/retail-react-app/app/components/loading-spinner'
// stripe
import {Elements} from '@stripe/react-stripe-js'
import {StripeCheckoutProvider} from '../../../components/contexts/stripe-checkout-context'
import StripePayment from './stripe-payment'
import {
    confirmStripePaymentIntent,
    updateStripePaymentIntent
} from '../../../custom-api/payment-methods/stripe/services/stripe-api-handler'
import useStripeCheckout from '../../../hooks/use-stripe-checkout'
import {priceRoudOff} from '../../../utils/stripe-utils'
import {createStripeCustomerSession} from '../../../custom-api/payment-methods/stripe/services/stripe-api-handler'
import {handleOrderStatus} from '../../../custom-api/order/services/api-handler'

// Sfmc
import {SfmcOrderConfirmationPayload} from '../../../utils/sfmc-utils'
import {sendSfmcEmail as sendSfmcOrderConfirmationEmail} from '../../../custom-api/sfmc/services/sfmc-api-handler'

const Checkout = () => {
    const {formatMessage} = useIntl()
    const navigate = useNavigation()
    const appOrigin = useAppOrigin()
    const {buildUrl, locale} = useMultiSite()
    const {getTokenWhenReady} = useAccessToken()
    const {step} = useCheckout()
    const {data: basket} = useCurrentBasket()
    const showToast = useToast()
    const {data: customer} = useCurrentCustomer()
    const {isRegistered, c_stripeCustomerID} = customer
    const {stripePromise, currency} = useStripeCheckout()
    const {mutateAsync: createOrder} = useShopperOrdersMutation('createOrder')
    const updatePaymentInstrumentInBasket = useShopperBasketsMutation(
        'updatePaymentInstrumentInBasket'
    )
    const {mutateAsync: removePaymentInstrumentFromBasket} = useShopperBasketsMutation(
        'removePaymentInstrumentFromBasket'
    )
    const location = useLocation()
    const [error, setError] = useState()
    const [isLoading, setIsLoading] = useState(false)
    const [showPlaceOrderButton, setShowPlaceOrderButton] = useState(true)
    const [isWalletPaymentSuccess, setIsWalletPaymentSuccess] = useState(false)
    const [customerSessionClientSecret, setCustomerSessionClientSecret] = useState('')
    const basketHasGCItems = !!basket?.giftCertificateItems

    // Remove paypal payment instrument if order got failed.
    useEffect(() => {
        // eslint-disable-next-line prettier/prettier
        location?.state?.removePaypalPaymentInstruent && (async function removePaypalPaymentInstrument() {
                try {
                    const paypalPaymentInstrument = basket?.paymentInstruments?.find(
                        (pi) => pi.paymentMethodId === 'PAYPAL'
                    )

                    if (paypalPaymentInstrument) {
                        await removePaymentInstrumentFromBasket({
                            parameters: {
                                basketId: basket.basketId,
                                paymentInstrumentId: paypalPaymentInstrument.paymentInstrumentId
                            }
                        })
                    }
                } catch (error) {
                    console.error('Error removing PayPal payment instrument:', error)
                }
                setShowPlaceOrderButton(false)
                setError(location?.state?.error?.message)
            })()
    }, [location])

    useEffect(() => {
        if (error || step === 4) {
            window.scrollTo({top: 0})
        }
    }, [error, step])

    const submitOrder = async () => {
        setIsLoading(true)
        try {
            const paymentInstrument = basket?.paymentInstruments?.find(
                (pi) => pi?.paymentMethodId === 'CREDIT_CARD'
            )
            const paymentCard = paymentInstrument?.paymentCard
            const paymentMethodId = paymentInstrument?.paymentMethodId
            if (paymentInstrument && paymentInstrument?.amount !== basket?.orderTotal) {
                let amount = basket?.orderTotal ?? 0
                const gcPaymentInstruments =
                    basket?.paymentInstruments?.filter(
                        (pi) => pi?.paymentMethodId === 'GIFT_CERTIFICATE'
                    ) || []

                const totalGiftCertificateAmount = gcPaymentInstruments.reduce(
                    (total, gc) => total + gc.amount,
                    0
                )

                if (totalGiftCertificateAmount && totalGiftCertificateAmount < amount) {
                    amount -= totalGiftCertificateAmount
                }
                if (paymentCard) {
                    await updatePaymentInstrumentInBasket.mutateAsync({
                        parameters: {
                            basketId: basket.basketId,
                            paymentInstrumentId: paymentInstrument.paymentInstrumentId
                        },
                        body: {
                            amount: amount,
                            paymentCard: {
                                cardType: paymentCard?.cardType,
                                expirationMonth: paymentCard?.expirationMonth,
                                expirationYear: paymentCard?.expirationYear,
                                maskedNumber: paymentCard?.maskedNumber
                            },
                            paymentMethodId: paymentMethodId
                        }
                    })
                }
            }

            const order = await createOrder({
                body: {basketId: basket.basketId}
            })
            const orderPayload = await SfmcOrderConfirmationPayload(order)

            // Create the gift certificate
            let gcData
            if (basket?.giftCertificateItems?.length > 0) {
                gcData = {
                    amount: basket.giftCertificateItems[0].amount,
                    recipientEmail: basket.giftCertificateItems[0].recipientEmail,
                    recipientName: basket.giftCertificateItems[0].recipientName,
                    senderName: basket.giftCertificateItems[0].senderName,
                    message: basket.giftCertificateItems[0].message,
                    orderNo: order.orderNo
                }
            }

            const isGiftCertificateRedeemed = await redeemGiftCertificate(
                getTokenWhenReady,
                order.orderNo,
                locale
            )
            if (!isGiftCertificateRedeemed) {
                showToast({
                    title: formatMessage(global.error.redeem_gc),
                    status: 'error'
                })
                setIsLoading(false)
                return
            }

            // Get the amount applied from the gift certificate
            const giftCertificatePaymentInstrument = basket.paymentInstruments.find(
                (pi) => pi.paymentMethodId === 'GIFT_CERTIFICATE'
            )
            // If gift certificate fully covers the order total, skip payment
            const giftCertificateAmount = giftCertificatePaymentInstrument?.amount || 0
            if (giftCertificateAmount >= basket?.orderTotal) {
                await handleOrderStatus(order.orderNo)
                // Fully redeemed by gift certificate, skip credit card step
                navigate(`/confirmation/${order.orderNo}`)
                setIsLoading(false)
                return
            }

            const paymentIntentId = order?.c_stripePaymentIntentID
            const confirmationTokenId = order?.c_stripeConfirmationToken
            // Calculate the remaining amount
            const remainingAmount = Math.max(basket?.orderTotal - giftCertificateAmount, 0)
            // Update stripe payment Intent with remaining amount
            const remainingAmountInCents = priceRoudOff(remainingAmount) // Convert to cents
            const payment_method_types = basketHasGCItems ? ['card'] : []
            // update stripe payment intent with order number
            await updateStripePaymentIntent(
                order?.orderNo,
                paymentIntentId,
                remainingAmountInCents,
                payment_method_types
            )
            // connfirm stripe payment and redirect to order confirmation page
            const confirmationUrl = `${appOrigin}${buildUrl('/confirmation')}`
            const result = await confirmStripePaymentIntent(
                paymentIntentId,
                confirmationTokenId,
                confirmationUrl,
                payment_method_types
            )
            if (result?.paymentConfirmResult?.status === 'succeeded') {
                if (gcData) {
                    const isGcCreated = await createGiftCertificate(gcData)
                    if (!isGcCreated) {
                        showToast({
                            title: formatMessage(global.error.create_gc),
                            status: 'error'
                        })
                    }
                }
                await handleOrderStatus(order.orderNo)
                navigate(`/confirmation/${order.orderNo}`)
                const emailResponse = await sendSfmcOrderConfirmationEmail(orderPayload)
                if (!emailResponse) {
                    showToast({
                        title: 'Failed to send confirmation email',
                        status: 'error'
                    })
                }
            }
        } catch (error) {
            const message = formatMessage({
                id: 'checkout.message.generic_error',
                defaultMessage: 'An unexpected error occurred during checkout.'
            })
            setError(message)
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        if (!isRegistered && !c_stripeCustomerID) {
            return
        }
        const fetchCustomerSession = async () => {
            try {
                const customerSessionSecret = await createStripeCustomerSession(c_stripeCustomerID)
                setCustomerSessionClientSecret(customerSessionSecret.customerSession.client_secret)
            } catch (error) {
                console.error('Error fetching customer session:', error)
            }
        }
        if (c_stripeCustomerID) {
            fetchCustomerSession()
        }
    }, [isRegistered, c_stripeCustomerID])

    // showing checkout skeleton while processing payment
    if (isWalletPaymentSuccess || (!isWalletPaymentSuccess && basket?.orderTotal === 0)) {
        return <CheckoutSkeleton />
    }

    const elementOptions = {
        mode: 'payment',
        amount: basket?.orderTotal
            ? priceRoudOff(basket?.orderTotal)
            : priceRoudOff(basket?.productTotal),
        currency: currency.toString().toLowerCase(),
        appearance: {
            theme: 'stripe'
        },
        paymentMethodCreation: 'manual',
        payment_method_types: basketHasGCItems ? ['card'] : [],
        ...(customerSessionClientSecret && {customerSessionClientSecret})
    }

    return (
        <Box className="page-color-inverted-theme" background="gray.50" flex="1">
            <Container
                data-testid="sf-checkout-container"
                maxWidth="container.xl"
                py={{base: 7, lg: 16}}
                px={{base: 0, lg: 8}}
            >
                <Grid templateColumns={{base: '1fr', lg: '66% 1fr'}} gap={{base: 10, xl: 20}}>
                    <GridItem>
                        <Stack spacing={4}>
                            {error && (
                                <Alert status="error" variant="left-accent">
                                    <AlertIcon />
                                    {error}
                                </Alert>
                            )}

                            <ContactInfo />

                            {basket?.giftCertificateItems?.length > 0 &&
                                basket?.productItems?.length > 0 && (
                                    <>
                                        <ShippingAddress />
                                        <ShippingOptions />
                                    </>
                                )}

                            {!basket?.giftCertificateItems?.length &&
                                basket?.productItems?.length > 0 && (
                                    <>
                                        <ShippingAddress />
                                        <ShippingOptions />
                                    </>
                                )}

                            {stripePromise ? (
                                <Elements options={elementOptions} stripe={stripePromise}>
                                    <StripePayment
                                        setShowPlaceOrderButton={setShowPlaceOrderButton}
                                        setIsWalletPaymentSuccess={setIsWalletPaymentSuccess}
                                    />
                                </Elements>
                            ) : (
                                <Skeleton isLoaded={false} width="100%" height="100%" />
                            )}

                            {step === 4 && showPlaceOrderButton && (
                                <Box pt={3} display={{base: 'none', lg: 'block'}}>
                                    <Container variant="form">
                                        <Button
                                            w="full"
                                            onClick={submitOrder}
                                            isLoading={isLoading}
                                            data-testid="sf-checkout-place-order-btn"
                                        >
                                            <FormattedMessage
                                                defaultMessage="Place Order"
                                                id="checkout.button.place_order"
                                            />
                                        </Button>
                                    </Container>
                                </Box>
                            )}
                        </Stack>
                    </GridItem>

                    <GridItem py={6} px={[4, 4, 4, 0]}>
                        <OrderSummary
                            basket={basket}
                            showTaxEstimationForm={false}
                            showCartItems={true}
                        />

                        {step === 4 && showPlaceOrderButton && (
                            <Box display={{base: 'none', lg: 'block'}} pt={2}>
                                <Button w="full" onClick={submitOrder} isLoading={isLoading}>
                                    <FormattedMessage
                                        defaultMessage="Place Order"
                                        id="checkout.button.place_order"
                                    />
                                </Button>
                            </Box>
                        )}
                    </GridItem>
                </Grid>
            </Container>

            {step === 4 && showPlaceOrderButton && (
                <Box
                    display={{lg: 'none'}}
                    position="sticky"
                    bottom="0"
                    px={4}
                    pt={6}
                    pb={11}
                    background="white"
                    borderTop="1px solid"
                    borderColor="gray.100"
                >
                    <Container variant="form">
                        <Button w="full" onClick={submitOrder} isLoading={isLoading}>
                            <FormattedMessage
                                defaultMessage="Place Order"
                                id="checkout.button.place_order"
                            />
                        </Button>
                    </Container>
                </Box>
            )}
        </Box>
    )
}

const CheckoutContainer = () => {
    const {data: customer} = useCurrentCustomer()
    const {data: basket} = useCurrentBasket()
    const navigate = useNavigation()
    const {locale, site, buildUrl} = useMultiSite()
    const {currency} = useCurrency()
    const {formatMessage} = useIntl()
    const productIds = basket?.productItems?.map(({productId}) => productId) ?? []
    const removeItemFromBasketMutation = useShopperBasketsMutation('removeItemFromBasket')
    const toast = useToast()
    const [isDeletingUnavailableItem, setIsDeletingUnavailableItem] = useState(false)

    const handleRemoveItem = async (product) => {
        await removeItemFromBasketMutation.mutateAsync(
            {
                parameters: {basketId: basket.basketId, itemId: product.itemId}
            },
            {
                onSuccess: () => {
                    toast({
                        title: formatMessage(TOAST_MESSAGE_REMOVED_ITEM_FROM_CART, {quantity: 1}),
                        status: 'success'
                    })
                },
                onError: () => {
                    toast({
                        title: formatMessage(API_ERROR_MESSAGE),
                        status: 'error'
                    })
                }
            }
        )
    }
    const handleUnavailableProducts = async (unavailableProductIds) => {
        setIsDeletingUnavailableItem(true)
        const productItems = basket?.productItems?.filter((item) =>
            unavailableProductIds?.includes(item.productId)
        )
        for (let item of productItems) {
            await handleRemoveItem(item)
        }
        setIsDeletingUnavailableItem(false)
    }

    if (!customer || !customer.customerId || !basket || !basket.basketId) {
        return <CheckoutSkeleton />
    }

    return (
        <StripeCheckoutProvider
            basket={basket}
            navigate={navigate}
            locale={locale}
            site={site}
            currency={currency}
            buildUrl={buildUrl}
        >
            <CheckoutProvider>
                {isDeletingUnavailableItem && <LoadingSpinner wrapperStyles={{height: '100vh'}} />}

                <Checkout />
                <UnavailableProductConfirmationModal
                    productIds={productIds}
                    handleUnavailableProducts={handleUnavailableProducts}
                />
            </CheckoutProvider>
        </StripeCheckoutProvider>
    )
}

export default CheckoutContainer
