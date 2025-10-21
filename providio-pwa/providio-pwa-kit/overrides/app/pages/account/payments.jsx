import React, {useState, useEffect} from 'react'
import {FormattedMessage, useIntl} from 'react-intl'
// Chakra Components
import {
    Heading,
    Stack,
    useStyleConfig,
    SimpleGrid,
    Skeleton
} from '@salesforce/retail-react-app/app/components/shared/ui'
import ActionCard from '@salesforce/retail-react-app/app/components/action-card'
// Hooks
import {useToast} from '@salesforce/retail-react-app/app/hooks/use-toast'
import {useCurrency} from '@salesforce/retail-react-app/app/hooks'
import {useCurrentCustomer} from '@salesforce/retail-react-app/app/hooks/use-current-customer'
import {useShopperCustomersMutation} from '@salesforce/commerce-sdk-react'
// Stripe
import {loadStripe} from '@stripe/stripe-js'
import {Elements} from '@stripe/react-stripe-js'
import getApiKeys from '../../custom-api/payment-methods/stripe/get-api-keys'
import StripePaymentElement from '../../components/stripe/account/stripe-payment-element'
import createStripeCustomer from '../../custom-api/payment-methods/stripe/get-stripe-customer'
import {createStripeCustomerSession} from '../../custom-api/payment-methods/stripe/services/stripe-api-handler'
// Constants
import {PAYMENT_SKELETON_COUNT} from '../../constants'

const Payments = () => {
    const showToast = useToast()
    const {formatMessage} = useIntl()
    const {currency} = useCurrency()
    const {data: customer} = useCurrentCustomer()
    const accountPaymentStyles = useStyleConfig('AccountPayments')
    const updateCustomerMutation = useShopperCustomersMutation('updateCustomer')

    const {isRegistered, c_stripeCustomerID} = customer
    const fullName = `${customer?.firstName} ${customer?.lastName}`
    const [stripePromise, setStripePromise] = useState('')
    const [isLoading, setIsLoading] = useState(true)
    const [isPaymentSuccess, setIsPaymentSuccess] = useState(false)
    const [customerSessionClientSecret, setCustomerSessionClientSecret] = useState('')

    const showError = (error) => {
        showToast({
            title: formatMessage(error),
            status: 'error'
        })
    }

    const handlePaymentSuccess = () => {
        setIsPaymentSuccess(!isPaymentSuccess)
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

    useEffect(() => {
        if (!isRegistered && !c_stripeCustomerID) {
            return
        }
        const fetchCustomerSession = async () => {
            try {
                const customerSessionSecret = await createStripeCustomerSession(c_stripeCustomerID)
                setCustomerSessionClientSecret(customerSessionSecret.customerSession.client_secret)
                if (customerSessionSecret) {
                    setIsLoading(false)
                }
            } catch (error) {
                console.error('Error fetching customer session:', error)
            }
        }
        fetchCustomerSession()
    }, [isRegistered, c_stripeCustomerID, isPaymentSuccess])

    const elementOptions = {
        mode: 'setup',
        currency: currency.toString().toLowerCase(),
        appearance: {
            theme: 'stripe'
        },
        paymentMethodTypes: ['card'],
        ...(customerSessionClientSecret && {customerSessionClientSecret})
    }

    return (
        <Stack spacing={4} data-testid="saved-cards">
            <Heading as="h1" {...accountPaymentStyles.heading}>
                <FormattedMessage defaultMessage="Payments" id="global.account.link.payments" />
            </Heading>
            {isLoading && c_stripeCustomerID ? (
                <SimpleGrid spacing={4}>
                    {new Array(PAYMENT_SKELETON_COUNT).fill().map((_, index) => {
                        return (
                            <ActionCard key={index}>
                                <Stack spacing={2} marginBottom={7}>
                                    <Skeleton height="40px" width="100%" />
                                    <Skeleton height="35px" width="70%" />
                                    <Skeleton height="40px" width="80%" />
                                    <Skeleton height="35px" width="90%" />
                                    <Skeleton height="40px" width="50%" />
                                </Stack>
                            </ActionCard>
                        )
                    })}
                </SimpleGrid>
            ) : (
                <>
                    <form>
                        <Stack spacing={8}>
                            <Stack spacing={5}>
                                {stripePromise && customerSessionClientSecret && (
                                    <Elements options={elementOptions} stripe={stripePromise}>
                                        <StripePaymentElement
                                            onPaymentSuccess={handlePaymentSuccess}
                                            isPaymentSuccess={isPaymentSuccess}
                                        />
                                    </Elements>
                                )}
                            </Stack>
                        </Stack>
                    </form>
                </>
            )}
        </Stack>
    )
}

export default Payments
