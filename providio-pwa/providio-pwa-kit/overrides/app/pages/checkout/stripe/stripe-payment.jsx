/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React, {useEffect, useState} from 'react'
import PropTypes from 'prop-types'
import {FormattedMessage, useIntl} from 'react-intl'
import {
    Box,
    Button,
    Checkbox,
    Container,
    Heading,
    Stack,
    Text,
    Divider
} from '@salesforce/retail-react-app/app/components/shared/ui'
import {useForm} from 'react-hook-form'
import {useToast} from '@salesforce/retail-react-app/app/hooks/use-toast'
import {useShopperBasketsMutation} from '@salesforce/commerce-sdk-react'
import {useCheckout} from '../util/checkout-context'
import {getCreditCardIcon} from '@salesforce/retail-react-app/app/utils/cc-utils'
import {
    ToggleCard,
    ToggleCardEdit,
    ToggleCardSummary
} from '@salesforce/retail-react-app/app/components/toggle-card'
import logger from '@salesforce/retail-react-app/app/utils/logger-instance'
import ShippingAddressSelection from '../partials/shipping-address-selection'
import AddressDisplay from '../../../components/address-display'
import {useCurrentBasket} from '../../../hooks/use-current-basket'
import {PromoCode, usePromoCode} from '@salesforce/retail-react-app/app/components/promo-code'
import GiftCertificateRedeemCode from '../../../components/gift-certificate-redeem-code'
import {API_ERROR_MESSAGE} from '@salesforce/retail-react-app/app/constants'
import useMultiSite from '@salesforce/retail-react-app/app/hooks/use-multi-site'
// stripe
import {useElements, useStripe} from '@stripe/react-stripe-js'
import StripePaymentForm from './stripe-payment-form'
import {createPaymentInstruments} from '../../../utils/stripe-utils'

// google services
import {addPaymentInfo} from '../../../google-services/checkout/add-payment-info'
import {useGoogleServices} from '../../../google-services/hooks/use-google-services'
import useMultiCountriesData from '../../../hooks/use-multi-country'

const StripePayment = (props) => {
    const {formatMessage} = useIntl()
    const {site} = useMultiSite()
    const stripe = useStripe()
    const elements = useElements()
    const {data: basket} = useCurrentBasket()
    const email = basket?.customerInfo?.email
    const selectedShippingAddress = basket?.shipments && basket?.shipments[0]?.shippingAddress
    const selectedBillingAddress = basket?.billingAddress
    const appliedPayment = basket?.paymentInstruments?.find(
        (pi) => pi?.paymentMethodId === 'CREDIT_CARD'
    )
    const [billingSameAsShipping, setBillingSameAsShipping] = useState(true) // By default, have billing addr to be the same as shipping
    const {mutateAsync: addPaymentInstrumentToBasket} = useShopperBasketsMutation(
        'addPaymentInstrumentToBasket'
    )
    const {mutateAsync: updateBillingAddressForBasket} = useShopperBasketsMutation(
        'updateBillingAddressForBasket'
    )
    const {mutateAsync: removePaymentInstrumentFromBasket} = useShopperBasketsMutation(
        'removePaymentInstrumentFromBasket'
    )
    const {mutateAsync: updateBasket} = useShopperBasketsMutation('updateBasket')

    const updateShippingAddressForShipment = useShopperBasketsMutation(
        'updateShippingAddressForShipment'
    )
    const {setPaymentMethodId, setShowPlaceOrderButton, setIsWalletPaymentSuccess} = props
    const {addEvent, addLayer, gaMeasurementID, gtmID} = useGoogleServices()
    const [showReviewOrderButton, setShowReviewOrderButton] = useState(true)

    const showToast = useToast()
    const showError = () => {
        showToast({
            title: formatMessage(API_ERROR_MESSAGE),
            status: 'error'
        })
    }

    const {step, STEPS, goToStep, goToNextStep} = useCheckout()
    const [isFormValid, setIsFormValid] = useState(false)
    logger.log(isFormValid)
    const [showCC, setShowCC] = useState(true)
    const [isStripeFrameMounted, setIsStripeFrameMounted] = useState(elements._isLoaderFrameMounted)

    const billingAddressForm = useForm({
        mode: 'onChange',
        shouldUnregister: false,
        defaultValues: {...selectedBillingAddress}
    })

    //set it up the billing address is false
    useEffect(() => {
        if (basket?.giftCertificateItems?.length > 0 && !basket?.productItems) {
            setBillingSameAsShipping(false)
        }
    }, [basket?.giftCertificateItems])

    useEffect(() => {
        if (elements) {
            setIsStripeFrameMounted(elements._isLoaderFrameMounted)
        }
    }, [elements, elements._isLoaderFrameMounted])

    // Using destructuring to remove properties from the object...
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const {removePromoCode, ...promoCodeProps} = usePromoCode()

    const paymentMethodForm = useForm()

    const onPaymentSubmit = async () => {
        const cardObject = JSON.parse(localStorage.getItem('cardData'))
        localStorage.removeItem('cardData')
        // create payment instruments
        const paymentMethod = 'CREDIT_CARD'
        return await createPaymentInstruments(
            basket,
            cardObject,
            addPaymentInstrumentToBasket,
            paymentMethod
        )
    }
    const countriesObj = useMultiCountriesData()
    const isPostalCodevalid = (countries, countryCode = 'US', billingPostalCode) => {
        let country = countries?.find((country) => {
            return country.key_value_string === countryCode
        })
        if (country?.c_zipCode) {
            const regex = new RegExp(country?.c_zipCode)
            return regex?.test(billingPostalCode)
        }
        return true
    }

    const isPhoneNumberValid = (countries, countryCode = 'US', billingPhoneNumber) => {
        let country = countries?.find((country) => {
            return country.key_value_string === countryCode
        })
        if (country?.c_phone) {
            const regex = new RegExp(country?.c_phone)
            return regex?.test(billingPhoneNumber)
        }
        return true
    }

    const onBillingSubmit = async () => {
        const billingAddress = billingSameAsShipping
            ? selectedShippingAddress
            : billingAddressForm.getValues()

        const isFormValid = await billingAddressForm.trigger()
        let hasError = false

        // Validate Phone Number
        if (
            billingAddress?.phone &&
            !isPhoneNumberValid(
                countriesObj?.countries,
                billingAddress?.countryCode,
                billingAddress?.phone
            )
        ) {
            billingAddressForm.setError('phone', {
                type: 'manual',
                message: 'Phone number is invalid'
            })
            hasError = true
        }

        // Validate Postal Code
        if (
            billingAddress?.postalCode &&
            !isPostalCodevalid(
                countriesObj?.countries,
                billingAddress?.countryCode,
                billingAddress?.postalCode
            )
        ) {
            billingAddressForm.setError('postalCode', {
                type: 'manual',
                message: 'Postal code is invalid'
            })
            hasError = true
        }

        if (hasError || !isFormValid) return

        // Using destructuring to remove properties from the object...
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const {addressId, creationDate, lastModified, preferred, ...address} = billingAddress

        if (basket?.giftCertificateItems?.length > 0 && !basket?.productItems?.length > 0) {
            await updateShippingAddressForShipment.mutateAsync({
                parameters: {
                    basketId: basket.basketId,
                    shipmentId: 'me',
                    useAsBilling: false
                },
                body: address
            })
        }
        return await updateBillingAddressForBasket({
            body: address,
            parameters: {basketId: basket.basketId}
        })
    }
    // Clear the c_stripeConfirmationToken when remove the paymentmethod
    const clearStripeConfirmationToken = async () => {
        try {
            await updateBasket({
                parameters: {basketId: basket.basketId},
                body: {c_stripeConfirmationToken: ''}
            })
        } catch (error) {
            console.error('Failed to remove c_stripeConfirmationToken:', error)
            showError('Failed to update the basket.')
        }
    }

    const onPaymentRemoval = async () => {
        try {
            await removePaymentInstrumentFromBasket({
                parameters: {
                    basketId: basket.basketId,
                    paymentInstrumentId: appliedPayment.paymentInstrumentId
                }
            })
            await clearStripeConfirmationToken()
            goToStep(STEPS.PAYMENT)
        } catch (e) {
            showError()
        }
    }

    const onSubmit = paymentMethodForm.handleSubmit(async (paymentFormValues) => {
        // Check if the applied payment is a gift certificate
        const isGiftCertificate = appliedPayment?.paymentMethodId === 'GIFT_CERTIFICATE'
        if (basket?.paymentInstruments?.[0]?.paymentMethodId === 'GIFT_CERTIFICATE') {
            // Check if partial redemption is needed (gift certificate doesn't cover full order)
            const isPartialRedemption = basket?.orderTotal > basket?.paymentInstruments?.[0]?.amount
            if (isPartialRedemption) {
                const {error: submitError} = await elements.submit()
                if (submitError) {
                    return
                }
                try {
                    // create Confirmation token for credit card
                    const data = await stripe.createConfirmationToken({
                        elements,
                        params: {
                            billing_details: {
                                email: email
                            }
                        }
                    })
                    if (!data?.confirmationToken) {
                        showError()
                        return
                    } else {
                        localStorage.setItem(
                            'cardData',
                            JSON.stringify(data?.confirmationToken?.payment_method_preview?.card)
                        )
                        await updateBasket({
                            parameters: {basketId: basket?.basketId},
                            body: {
                                c_stripeConfirmationToken: data?.confirmationToken?.id
                            }
                        })
                    }
                } catch (error) {
                    logger.error('stripe checkout', {
                        namespace: 'stripe.chekcout.validateFormAndCreateConfirmationToken',
                        additionalProperties: {error: error.message}
                    })
                    throw new Error('An unexpected error occurred', error)
                }
                await onPaymentSubmit(paymentFormValues)
            }

            // If successful `onBillingSubmit` returns the updated basket. If the form was invalid on
            // submit, `undefined` is returned.
            const updatedBasket = await onBillingSubmit()
            // google services
            if (gaMeasurementID || gtmID) {
                await addPaymentInfo(basket, site, gaMeasurementID, gtmID, addEvent, addLayer)
            }

            if (updatedBasket) {
                goToNextStep()
            }
        } else {
            const {error: submitError} = await elements.submit()
            if (submitError) {
                return
            }
            if (
                !basket.c_stripeConfirmationToken ||
                !basket.c_stripePaymentIntentID ||
                isStripeFrameMounted
            ) {
                try {
                    // create Confirmation token for credit card
                    const data = await stripe.createConfirmationToken({
                        elements,
                        params: {
                            billing_details: {
                                email: email
                            }
                        }
                    })
                    if (!data?.confirmationToken) {
                        showError()
                        return
                    } else {
                        setIsStripeFrameMounted(false)
                        localStorage.setItem(
                            'cardData',
                            JSON.stringify(data?.confirmationToken?.payment_method_preview?.card)
                        )
                        await updateBasket({
                            parameters: {basketId: basket?.basketId},
                            body: {
                                c_stripeConfirmationToken: data?.confirmationToken?.id
                            }
                        })
                    }
                } catch (error) {
                    logger.error('stripe checkout', {
                        namespace: 'stripe.chekcout.validateFormAndCreateConfirmationToken',
                        additionalProperties: {error: error.message}
                    })
                    throw new Error('An unexpected error occurred', error)
                }
            }

            // If no gift certificate is applied, proceed with the normal payment flow
            if (!appliedPayment || isGiftCertificate) {
                await onPaymentSubmit(paymentFormValues)
            }

            const updatedBasket = await onBillingSubmit()
            // google services
            if (gaMeasurementID || gtmID) {
                await addPaymentInfo(basket, site, gaMeasurementID, gtmID, addEvent, addLayer)
            }

            if (updatedBasket) {
                goToNextStep()
            }
        }
    })

    return (
        <ToggleCard
            id="step-3"
            title={formatMessage({defaultMessage: 'Payment', id: 'checkout_payment.title.payment'})}
            editing={step === STEPS.PAYMENT}
            isLoading={
                paymentMethodForm.formState.isSubmitting ||
                billingAddressForm.formState.isSubmitting
            }
            disabled={appliedPayment == null}
            onEdit={() => goToStep(STEPS.PAYMENT)}
        >
            <ToggleCardEdit>
                <Box mt={-2} mb={4}>
                    <PromoCode {...promoCodeProps} itemProps={{border: 'none'}} />
                    <GiftCertificateRedeemCode
                        setShowCC={setShowCC}
                        setIsFormValid={setIsFormValid}
                    />
                </Box>

                <Stack spacing={6}>
                    {!appliedPayment?.paymentCard && showCC ? (
                        <Stack spacing={4}>
                            <StripePaymentForm
                                onBillingSubmit={onBillingSubmit}
                                setPaymentMethodId={setPaymentMethodId}
                                setShowPlaceOrderButton={setShowPlaceOrderButton}
                                setShowReviewOrderButton={setShowReviewOrderButton}
                                setIsWalletPaymentSuccess={setIsWalletPaymentSuccess}
                            />
                        </Stack>
                    ) : (
                        showCC && (
                            <Stack spacing={3}>
                                <Heading as="h3" fontSize="md">
                                    <FormattedMessage
                                        defaultMessage="Credit Card"
                                        id="checkout_payment.heading.credit_card"
                                    />
                                </Heading>
                                <Stack direction="row" spacing={4}>
                                    <PaymentCardSummary payment={appliedPayment} />
                                    <Button
                                        variant="link"
                                        size="sm"
                                        colorScheme="red"
                                        onClick={onPaymentRemoval}
                                    >
                                        <FormattedMessage
                                            defaultMessage="Remove"
                                            id="checkout_payment.action.remove"
                                        />
                                    </Button>
                                </Stack>
                            </Stack>
                        )
                    )}

                    <Divider borderColor="gray.100" />

                    <Stack spacing={2}>
                        <Heading as="h3" fontSize="md">
                            <FormattedMessage
                                defaultMessage="Billing Address"
                                id="checkout_payment.heading.billing_address"
                            />
                        </Heading>
                        {/* Checkbox will be enabled and displayed only when there are product items in the basket */}
                        {basket?.productItems?.length > 0 && (
                            <Checkbox
                                name="billingSameAsShipping"
                                isChecked={billingSameAsShipping}
                                onChange={(e) => setBillingSameAsShipping(e.target.checked)}
                            >
                                <Text fontSize="sm" color="gray.700">
                                    <FormattedMessage
                                        defaultMessage="Same as shipping address"
                                        id="checkout_payment.label.same_as_shipping"
                                    />
                                </Text>
                            </Checkbox>
                        )}

                        {billingSameAsShipping && selectedShippingAddress && (
                            <Box pl={7}>
                                <AddressDisplay address={selectedShippingAddress} />
                            </Box>
                        )}
                    </Stack>

                    {!billingSameAsShipping && (
                        <ShippingAddressSelection
                            form={billingAddressForm}
                            selectedAddress={selectedBillingAddress}
                            hideSubmitButton
                        />
                    )}

                    {showReviewOrderButton && (
                        <Box pt={3}>
                            <Container variant="form">
                                <Button w="full" onClick={onSubmit}>
                                    <FormattedMessage
                                        defaultMessage="Review Order"
                                        id="checkout_payment.button.review_order"
                                    />
                                </Button>
                            </Container>
                        </Box>
                    )}
                </Stack>
            </ToggleCardEdit>

            <ToggleCardSummary>
                <Stack spacing={6}>
                    {(appliedPayment?.paymentMethodId === 'PAYPAL' && (
                        <Stack spacing={3}>
                            <Heading as="h3" fontSize="md">
                                <FormattedMessage
                                    defaultMessage="PayPal"
                                    id="checkout_payment.heading.paypal"
                                />
                            </Heading>
                        </Stack>
                    )) ||
                        (appliedPayment && showCC && (
                            <Stack spacing={3}>
                                <Heading as="h3" fontSize="md">
                                    <FormattedMessage
                                        defaultMessage="Credit Card"
                                        id="checkout_payment.heading.credit_card"
                                    />
                                </Heading>
                                <PaymentCardSummary payment={appliedPayment} />
                            </Stack>
                        ))}

                    <Divider borderColor="gray.100" />

                    {selectedBillingAddress && (
                        <Stack spacing={2}>
                            <Heading as="h3" fontSize="md">
                                <FormattedMessage
                                    defaultMessage="Billing Address"
                                    id="checkout_payment.heading.billing_address"
                                />
                            </Heading>
                            <AddressDisplay address={selectedBillingAddress} />
                        </Stack>
                    )}
                </Stack>
            </ToggleCardSummary>
        </ToggleCard>
    )
}

const PaymentCardSummary = ({payment}) => {
    const CardIcon = getCreditCardIcon(payment?.paymentCard?.cardType)
    return (
        <Stack direction="row" alignItems="center" spacing={3}>
            {CardIcon && <CardIcon layerStyle="ccIcon" />}

            <Stack direction="row">
                <Text>{payment?.paymentCard?.cardType}</Text>
                <Text>&bull;&bull;&bull;&bull; {payment?.paymentCard?.numberLastDigits}</Text>
                <Text>
                    {payment?.paymentCard?.expirationMonth}/{payment?.paymentCard?.expirationYear}
                </Text>
            </Stack>
        </Stack>
    )
}

PaymentCardSummary.propTypes = {payment: PropTypes.object}

StripePayment.propTypes = {
    setPaymentMethodId: PropTypes.any,
    setShowPlaceOrderButton: PropTypes.any,
    setIsWalletPaymentSuccess: PropTypes.any
}
export default StripePayment
