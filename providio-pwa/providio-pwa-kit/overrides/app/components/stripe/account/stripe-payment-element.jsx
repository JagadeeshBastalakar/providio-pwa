import React, {useState, useEffect} from 'react'
import {FormattedMessage, useIntl} from 'react-intl'
import PropTypes from 'prop-types'
// Chakra Components
import {
    Box,
    Text,
    Button,
    useStyleConfig
} from '@salesforce/retail-react-app/app/components/shared/ui'
// Hooks
import {useAppOrigin} from '@salesforce/retail-react-app/app/hooks/use-app-origin'
import {useToast} from '@salesforce/retail-react-app/app/hooks/use-toast'
import useMultiSite from '@salesforce/retail-react-app/app/hooks/use-multi-site'
import {useCurrentBasket} from '../../../hooks/use-current-basket'
import {useCurrentCustomer} from '@salesforce/retail-react-app/app/hooks/use-current-customer'
// stripe
import {PaymentElement, useStripe, useElements} from '@stripe/react-stripe-js'
import {createStripeSetupIntent} from '../../../custom-api/payment-methods/stripe/services/stripe-api-handler'
// Constants
import {Successfully_Attached_Payment, Error_Attaching_Payment} from '../../../constants'

const StripePaymentElement = ({onPaymentSuccess, isPaymentSuccess}) => {
    const stripe = useStripe()
    const showToast = useToast()
    const elements = useElements()
    const {formatMessage} = useIntl()
    const appOrigin = useAppOrigin()
    const {buildUrl} = useMultiSite()
    const {data: basket} = useCurrentBasket()
    const {data: customer} = useCurrentCustomer()
    const accountPaymentStyles = useStyleConfig('AccountPayments')

    const {c_stripeCustomerID} = customer
    const email = basket?.customerInfo?.email
    const returnUrl = `${appOrigin}${buildUrl('/account/payments')}`

    const [clientSecret, setClientSecret] = useState(null)
    const basketHasGCItems = !!basket?.giftCertificateItems

    useEffect(() => {
        const fetchSetupClientSecret = async () => {
            if (c_stripeCustomerID) {
                const secret = await createStripeSetupIntent(c_stripeCustomerID)
                setClientSecret(secret.setupIntent.client_secret)
            }
        }
        fetchSetupClientSecret()
    }, [c_stripeCustomerID, isPaymentSuccess])

    const handleCardOnSaveBtn = async () => {
        if (!stripe || !elements) {
            return
        }
        const {error: submitError} = await elements.submit()
        if (submitError) {
            return
        }
        try {
            const result = await stripe.confirmSetup({
                elements,
                confirmParams: {
                    return_url: returnUrl
                },
                redirect: 'if_required',
                clientSecret: clientSecret
            })
            if (result?.setupIntent?.status == 'succeeded') {
                showToast({
                    title: formatMessage(Successfully_Attached_Payment, {quantity: 1}),
                    status: 'success',
                    isClosable: true
                })
                elements.getElement(PaymentElement).clear()
                if (onPaymentSuccess) {
                    onPaymentSuccess()
                }
            }
        } catch (error) {
            showToast({
                title: formatMessage(Error_Attaching_Payment, {quantity: 1}),
                status: 'error',
                isClosable: true
            })
            console.log('Error confirming setup:', error)
        }
    }

    const handleCardOnCancelBtn = () => {
        elements.getElement(PaymentElement).clear()
    }

    const paymentElementOptions = {
        layout: {
            type: 'accordion',
            defaultCollapsed: false,
            radios: true,
            spacedAccordionItems: false
        },
        defaultValues: {
            billingDetails: {
                email: email
            }
        },
        payment_method_types: basketHasGCItems ? ['card'] : []
    }

    return (
        <form>
            <PaymentElement id="payment-element" options={paymentElementOptions} />
            <Box {...accountPaymentStyles.ccFormBtnWrapper}>
                <Button size="md" onClick={handleCardOnSaveBtn}>
                    <Text>
                        <FormattedMessage
                            defaultMessage="Save"
                            id="account_payment_selection.save.credit_card"
                        />
                    </Text>
                </Button>
                <Button ml={2} onClick={handleCardOnCancelBtn} size="md" type="button">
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

StripePaymentElement.propTypes = {
    onPaymentSuccess: PropTypes.func,
    isPaymentSuccess: PropTypes.any
}

export default StripePaymentElement
