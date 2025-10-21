/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import React, {useState, useEffect} from 'react'
import {FormattedMessage, useIntl} from 'react-intl'
import PropTypes from 'prop-types'

// Chakra Components
import {
    Box,
    Text,
    Stack,
    RadioGroup,
    Radio,
    Flex,
    Tooltip,
    Button,
    useStyleConfig
} from '@salesforce/retail-react-app/app/components/shared/ui'
import {LockIcon} from '../../icons'

// Utilities
import {useShopperCustomersMutation} from '@salesforce/commerce-sdk-react'

// Hooks
import {useToast} from '@salesforce/retail-react-app/app/hooks/use-toast'
import {useCurrentCustomer} from '@salesforce/retail-react-app/app/hooks/use-current-customer'

// Stripe
import {loadStripe} from '@stripe/stripe-js'
import {Elements} from '@stripe/react-stripe-js'
import StripeCardElement from '../stripe-card-element'
import getApiKeys from '../../../custom-api/payment-methods/stripe/get-api-keys'
import createStripeCustomer from '../../../custom-api/payment-methods/stripe/get-stripe-customer'
import AttachStripePaymentMethod from '../../../custom-api/payment-methods/stripe/attach-stripe-payment-method'
import FetchSavedPaymentMethods from '../../../custom-api/payment-methods/stripe/fetch-saved-stripe-payment-method'

// Constants
import {Successfully_Attached_Payment, Error_Attaching_Payment} from '../../../constants'

const StripeAddPaymentForm = ({setAddNewCard, SetPaymentDetails}) => {
    const showToast = useToast()
    const {formatMessage} = useIntl()
    const updateCustomerMutation = useShopperCustomersMutation('updateCustomer')
    const {data: customer} = useCurrentCustomer()
    const accountPaymentStyles = useStyleConfig('AccountPayments')

    const fullName = `${customer?.firstName} ${customer?.lastName}`
    const [stripePromise, setStripePromise] = useState('')
    const [isFormValid, setIsFormValid] = useState(false)
    const [cardDetails, SetCardDetails] = useState({})

    const showError = (error) => {
        showToast({
            title: formatMessage(error),
            status: 'error'
        })
    }

    useEffect(() => {
        const stripeApiCall = async () => {
            try {
                const StripeApi = new getApiKeys()
                const stripeResult = await StripeApi.getPublishableKey()
                setStripePromise(loadStripe(stripeResult.publishablekey))

                // Create customer ID and update it in the customer profile
                const stripeCustomerId = await createStripeCustomer(
                    fullName,
                    customer,
                    updateCustomerMutation
                )
                console.log('Stripe customer ID:', stripeCustomerId)
            } catch (error) {
                showError(error)
                console.error('Error in stripeApiCall:', error)
            }
        }
        stripeApiCall()
    }, [])

    const handleCardOnSaveBtn = async () => {
        try {
            const isPaymentAttached = await AttachStripePaymentMethod(cardDetails, customer)
            if (isPaymentAttached) {
                const savedPayments = await FetchSavedPaymentMethods(customer?.c_stripeCustomerID)
                showToast({
                    title: formatMessage(Successfully_Attached_Payment, {quantity: 1}),
                    status: 'success',
                    isClosable: true
                })

                if (savedPayments) {
                    SetPaymentDetails(savedPayments)
                }
                setAddNewCard(false)
            }
        } catch (error) {
            showToast({
                title: formatMessage(Error_Attaching_Payment, {quantity: 1}),
                status: 'error',
                isClosable: true
            })
        }
    }

    const handleCardOnCancelBtn = () => {
        setAddNewCard(false)
    }

    return (
        <form>
            <Stack spacing={8}>
                <Stack spacing={5}>
                    <Box {...accountPaymentStyles.ccFormWrapper}>
                        <RadioGroup value="cc">
                            <Box {...accountPaymentStyles.ccFormHeadingWrapper}>
                                <Radio value="cc">
                                    <Flex justify="space-between">
                                        <Stack direction="row" align="center">
                                            <Text fontWeight="bold">
                                                <FormattedMessage
                                                    defaultMessage="Credit Card"
                                                    id="payment_selection.heading.credit_card"
                                                />
                                            </Text>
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
                                        </Stack>
                                    </Flex>
                                </Radio>
                            </Box>
                            <Box {...accountPaymentStyles.ccFormInputWrapper}>
                                <Stack {...accountPaymentStyles.ccFormInputBox}>
                                    {stripePromise && (
                                        <>
                                            <Elements stripe={stripePromise}>
                                                <>
                                                    <StripeCardElement
                                                        setIsFormValid={setIsFormValid}
                                                        SetCardDetails={SetCardDetails}
                                                    />
                                                </>
                                            </Elements>
                                        </>
                                    )}
                                </Stack>
                            </Box>
                        </RadioGroup>
                    </Box>
                </Stack>
            </Stack>
            <Box {...accountPaymentStyles.ccFormBtnWrapper}>
                <Button size="md" onClick={handleCardOnSaveBtn} isDisabled={!isFormValid}>
                    <Text>
                        <FormattedMessage
                            defaultMessage="Save"
                            id="account_payment_selection.save.credit_card"
                        />
                    </Text>
                </Button>
                <Button ml={2} onClick={handleCardOnCancelBtn} size="md">
                    <Text>
                        <FormattedMessage
                            defaultMessage="Cancel"
                            id="account_payment_selection.cancel.credit_card"
                        />
                    </Text>
                </Button>
            </Box>
        </form>
    )
}

StripeAddPaymentForm.propTypes = {
    setAddNewCard: PropTypes.func,
    SetPaymentDetails: PropTypes.func
}

export default StripeAddPaymentForm
