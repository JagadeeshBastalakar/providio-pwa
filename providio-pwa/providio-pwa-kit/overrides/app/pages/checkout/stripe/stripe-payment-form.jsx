import React, {useState, useEffect} from 'react'
import {FormattedMessage, FormattedNumber, useIntl} from 'react-intl'
import PropTypes from 'prop-types'
// Chakra Components
import {
    Box,
    Flex,
    Tooltip,
    Container,
    Button,
    Icon
} from '@salesforce/retail-react-app/app/components/shared/ui'
import {Text} from '@chakra-ui/react'
import {FaPaypal, FaRegCircle} from 'react-icons/fa'
import {LockIcon, RadioCheckedIcon} from '../../../components/icons'
import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'
// hooks
import {useShopperBasketsMutation} from '@salesforce/commerce-sdk-react'
import {useCurrentCustomer} from '@salesforce/retail-react-app/app/hooks/use-current-customer'
import logger from '@salesforce/retail-react-app/app/utils/logger-instance'
import LoadingSpinner from '@salesforce/retail-react-app/app/components/loading-spinner'
import {useSearchParams} from '@salesforce/retail-react-app/app/hooks'
// preferences
import {useSiteCustomPreferences} from '../../../hooks/use-site-custom-preferences'
// Stripe
import {useStripe, useElements, PaymentElement} from '@stripe/react-stripe-js'
import useStripeCheckout from '../../../hooks/use-stripe-checkout'

import GetStripePaymentIntent from '../../../custom-api/payment-methods/stripe/get-payment-intent'
import PayPal from '../paypal'

const StripePaymentForm = (props) => {
    const {formatMessage} = useIntl()
    const appOrigin = getAppOrigin()
    const {data: customer} = useCurrentCustomer()
    const [searchParams] = useSearchParams()
    const {stripePromise, basket, currency, updateCustomerMutation, buildUrl, site} =
        useStripeCheckout()
    const {
        onBillingSubmit,
        setShowPlaceOrderButton,
        setShowReviewOrderButton,
        setIsWalletPaymentSuccess
    } = props
    const stripe = useStripe()
    const elements = useElements()
    const {mutateAsync: updateBasket} = useShopperBasketsMutation('updateBasket')

    const email = basket?.customerInfo?.email
    const errorCode = searchParams?.error
    const [showPayPal, setShowPayPal] = useState(false)
    const [isHovered, setIsHovered] = useState(false)
    const [message, setMessage] = useState(null)
    const [loading, setLoading] = useState(false)
    const [isWallet, setIsWallet] = useState(false)
    const [clientSecret, setClientSecret] = useState()
    const basketHasGCItems = !!basket?.giftCertificateItems
    const {getcustomPreferencevalue} = useSiteCustomPreferences()
    const isPaypalEnabled = getcustomPreferencevalue('pwaEnablePaypal')

    useEffect(() => {
        if (errorCode) {
            setMessage(errorCode)
        }
    }, [errorCode])

    useEffect(() => {
        const fetchStripePaymentIntent = async () => {
            const result = await GetStripePaymentIntent(
                basket,
                customer,
                updateCustomerMutation,
                currency,
                site
            )
            if (result?.error) {
                alert()
            } else {
                setClientSecret(result?.paymentIntent?.client_secret)
                // update basket with custom fields
                return await updateBasket({
                    parameters: {basketId: basket?.basketId},
                    body: {
                        c_stripePaymentIntentID: result?.paymentIntent?.id
                    }
                })
            }
        }
        if (stripePromise) {
            fetchStripePaymentIntent()
        }
    }, [stripePromise])

    useEffect(() => {
        if (elements) {
            const paymentElement = elements ? elements.getElement('payment') : null
            if (paymentElement) {
                paymentElement.on('ready', () => {
                    paymentElement.on('change', async function (event) {
                        const paypalElement = document.getElementById('_paypal')
                        setShowPlaceOrderButton(true)
                        setShowReviewOrderButton(true)
                        setIsWallet(false)
                        if (paypalElement?.getAttribute('data-ispaypal-selected') === 'true') {
                            setIsWallet(false)
                            setShowPlaceOrderButton(false)
                            setShowReviewOrderButton(false)
                            paypalElement?.setAttribute('data-ispaypal-selected', 'false')
                            return
                        } else {
                            setShowPayPal(false)
                        }
                        if (event.complete) {
                            if (event?.value?.type !== 'card') {
                                setIsWallet(true)
                                setShowPlaceOrderButton(false)
                                setShowReviewOrderButton(false)
                                localStorage.setItem('paymentType', event?.value?.type)
                                return await updateBasket({
                                    parameters: {basketId: basket?.basketId},
                                    body: {
                                        c_stripePaymentMethodID: event?.value?.type
                                    }
                                })
                            }
                        }
                    })
                })
            }
        }
    }, [elements])

    // payment submit for wallet and BNPL payments not for credit card
    const handleSubmit = async () => {
        if (!stripe || !elements) {
            return
        }

        // vlidate element fields
        const {error: submitError} = await elements.submit()
        if (submitError) {
            setLoading(false)
            return
        }

        setLoading(true)
        // If successful `onBillingSubmit` returns the updated basket. If the form was invalid on
        // submit, `undefined` is returned.
        const updatedBasket = await onBillingSubmit()
        if (!updatedBasket) {
            setLoading(false)
            return
        }

        try {
            const {error} = await stripe.confirmPayment({
                elements,
                clientSecret,
                confirmParams: {
                    return_url: `${appOrigin}${buildUrl('/checkout/stripe-confirm')}`
                }
            })

            if (error) {
                setMessage(error.message)
            }

            setLoading(false)
        } catch (error) {
            setIsWalletPaymentSuccess(false)
            logger.error('stripe checkout', {
                namespace: 'stripe.chekcout.handleSubmit',
                additionalProperties: {error: error.message}
            })
            setMessage(
                'For technical reasons, your request could not be handled properly at this time. We apologize for any inconvenience.'
            )
            setLoading(false)
        }
    }

    const paymentElementOptions = {
        layout: {
            type: 'accordion',
            defaultCollapsed: false,
            radios: true,
            spacedAccordionItems: true
        },
        defaultValues: {
            billingDetails: {
                email: email
            }
        },
        payment_method_types: basketHasGCItems ? ['card'] : []
    }

    const handlePayPalToggle = () => {
        const paymentElement = elements ? elements.getElement('payment') : null
        paymentElement && paymentElement.collapse('true')
        setIsWallet(false)
        setShowPayPal(true)
    }
    return (
        <form>
            <PaymentElement id="payment-element" options={paymentElementOptions} />
            {isPaypalEnabled && (
                <>
                    <Box
                        mt="1%"
                        padding="2% 16.8px"
                        width="100%"
                        borderRadius={'5px'}
                        border="1px solid #e6e6e6"
                        boxShadow={
                            '0px 1px 1px rgba(0, 0, 0, 0.03), 0px 3px 6px rgba(0, 0, 0, 0.02)'
                        }
                        onClick={handlePayPalToggle}
                        cursor="pointer"
                        opacity={isHovered ? '1' : '0.6'}
                        onMouseEnter={() => setIsHovered(true)}
                        onMouseLeave={() => setIsHovered(false)}
                        id="_paypal"
                        data-ispaypal-selected={showPayPal}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                // Toggle the PayPal selection when Enter or Space is pressed
                                handlePayPalToggle()
                            }
                        }}
                        tabIndex="0"
                        role="button"
                    >
                        <Box display="flex" alignItems="center">
                            {showPayPal ? (
                                <Icon viewBox="0 0 100 100" boxSize={4} mr={2}>
                                    <RadioCheckedIcon />
                                </Icon>
                            ) : (
                                <Icon as={FaRegCircle} viewBox="0 0 100 100" boxSize={4} mr={2} />
                            )}
                            <Icon as={FaPaypal} boxSize={5} mr={2} />
                            <Text fontSize="md" fontWeight="500">
                                <FormattedMessage
                                    defaultMessage="PayPal"
                                    id="checkout_payment.heading.paypal"
                                />
                            </Text>
                        </Box>
                    </Box>
                    {showPayPal && (
                        <Box mt={4}>
                            <PayPal />
                        </Box>
                    )}
                </>
            )}
            {isWallet ? (
                <Box pt={3}>
                    <Container variant="form">
                        <Button disabled={!stripe || !elements} w="full" onClick={handleSubmit}>
                            <Flex justify="space-between">
                                <Text alignSelf="flex-end" fontWeight="600">
                                    <Tooltip
                                        hasArrow
                                        placement="top"
                                        label={formatMessage({
                                            defaultMessage:
                                                'This is a secure SSL encrypted payment.',
                                            id: 'payment_selection.tooltip.secure_payment'
                                        })}
                                    >
                                        <LockIcon color="gray.700" boxSize={5} />
                                    </Tooltip>
                                </Text>
                                <Text fontWeight="bold" ml={2}>
                                    <FormattedMessage
                                        defaultMessage="Pay"
                                        id="checkout.button.pay"
                                    />
                                </Text>
                                <Text fontWeight="bold" ml={2}>
                                    <FormattedNumber
                                        value={basket?.orderTotal}
                                        style="currency"
                                        currency={currency}
                                    />
                                </Text>
                            </Flex>
                        </Button>
                        {/* Show an error messages */}
                        {message && (
                            <Text id="payment-message" color={'red'}>
                                {message}
                            </Text>
                        )}
                    </Container>

                    {loading && <LoadingSpinner />}
                </Box>
            ) : (
                <></>
            )}
        </form>
    )
}

StripePaymentForm.propTypes = {
    onBillingSubmit: PropTypes.any,
    setShowPlaceOrderButton: PropTypes.any,
    setShowReviewOrderButton: PropTypes.any,
    setIsWalletPaymentSuccess: PropTypes.any
}

export default StripePaymentForm
