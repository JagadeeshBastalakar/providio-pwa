import React, {useEffect} from 'react'
import PropTypes from 'prop-types'
// hooks
import {useCurrentBasket} from '../../../hooks/use-current-basket'
import {
    useUsid,
    useShopperOrdersMutation,
    useShopperBasketsMutation
} from '@salesforce/commerce-sdk-react'
import {useSearchParams} from '@salesforce/retail-react-app/app/hooks'
import useNavigation from '@salesforce/retail-react-app/app/hooks/use-navigation'
import logger from '@salesforce/retail-react-app/app/utils/logger-instance'
// ui
import {
    Text,
    Flex,
    Spinner,
    Modal,
    ModalOverlay,
    ModalContent,
    ModalBody,
    useDisclosure
} from '@salesforce/retail-react-app/app/components/shared/ui'
// stripe
import {retrieveStripePaymentIntent} from '../../../custom-api/payment-methods/stripe/services/stripe-api-handler'
import {
    createPaymentInstruments,
    formatAddress,
    formatName,
    handleShippingAddressChange,
    stripeCreateOrder
} from '../../../utils/stripe-utils'
import {handleOrderStatus} from '../../../custom-api/order/services/api-handler'

function PaymentProcessingModal({isOpen}) {
    return (
        <Modal isOpen={isOpen} isCentered>
            <ModalOverlay />
            <ModalContent maxW="400px" p={6} boxShadow="lg" borderRadius="lg" textAlign="center">
                <ModalBody>
                    <Flex direction="column" align="center" justify="center" py={6}>
                        <Spinner size="lg" color="teal.500" thickness="4px" />
                        <Text fontSize="lg" fontWeight="bold" mt={4}>
                            Processing order...
                        </Text>
                        <Text fontSize="sm" mt={2} color="gray.600">
                            Please dont close this page while we process your order.
                        </Text>
                    </Flex>
                </ModalBody>
            </ModalContent>
        </Modal>
    )
}

const StripePaymentConfirm = () => {
    const [searchParams] = useSearchParams()
    const {data: basket, refetch} = useCurrentBasket()
    const {usid} = useUsid()
    const navigate = useNavigation()
    const {mutateAsync: createOrder} = useShopperOrdersMutation('createOrder')
    const {mutateAsync: addPaymentInstrumentToBasket} = useShopperBasketsMutation(
        'addPaymentInstrumentToBasket'
    )
    const {mutateAsync: updateShippingAddressForShipment} = useShopperBasketsMutation(
        'updateShippingAddressForShipment'
    )
    const paymentIntent = searchParams?.payment_intent
    const isPdpExpressCheckout =
        typeof window !== 'undefined'
            ? sessionStorage.getItem('isPdpExpressCheckout') === 'true'
            : false

    const {isOpen, onOpen, onClose} = useDisclosure()

    useEffect(() => {
        onOpen() // Open the modal on page load
    }, [onOpen])

    useEffect(() => {
        const fetchBasket = async () => {
            await refetch()
        }
        if (isPdpExpressCheckout) {
            fetchBasket()
        }
    }, [])

    useEffect(() => {
        const handlePaymentUpdate = async () => {
            try {
                const result = await retrieveStripePaymentIntent(paymentIntent)
                if (result?.paymentIntent?.status === 'succeeded') {
                    // handle express checkout
                    const eventType = localStorage.getItem('eventType')
                    if (eventType && eventType === 'expressCheckout') {
                        // update shipping address from payment Intent
                        const shippingAddObj = await formatAddress(
                            result?.paymentIntent?.shipping?.address
                        )
                        const payerName = result?.paymentIntent?.shipping?.name
                        const name = await formatName(payerName)
                        shippingAddObj.firstName = name?.firstName
                        shippingAddObj.lastName = name?.lastName
                        await handleShippingAddressChange(
                            basket,
                            shippingAddObj,
                            updateShippingAddressForShipment
                        )
                        localStorage.removeItem('eventType')
                    }

                    // create payment instruments
                    const paymentMethodId = 'STRIPE_PAYMENT'
                    await createPaymentInstruments(
                        basket,
                        '',
                        addPaymentInstrumentToBasket,
                        paymentMethodId
                    )
                    const order = await stripeCreateOrder(usid, basket, createOrder)
                    if (order) {
                        const orderNo = order.orderNo
                        sessionStorage.removeItem('isPdpExpressCheckout')
                        await handleOrderStatus(orderNo)
                        navigate(`/confirmation/${orderNo}`)
                    }
                } else {
                    const error = result?.paymentIntent?.last_payment_error?.code
                    logger.error('stripe payment confirm', {
                        namespace: 'stripe.payment.failure',
                        additionalProperties: {
                            error: result?.paymentIntent?.last_payment_error?.message
                        }
                    })
                    navigate(`/checkout/stripe?error=${error}`)
                }
            } catch (error) {
                logger.error('stripe payment confirm', {
                    namespace: 'stripe.payment.confirm',
                    additionalProperties: {error: error.message}
                })
            }
        }

        if (basket?.productItems?.length > 0 && basket?.orderTotal > 0) {
            handlePaymentUpdate()
        }
    }, [basket?.orderTotal])

    return (
        <>
            {/* Modal will automatically open on page load */}
            <PaymentProcessingModal isOpen={isOpen} onClose={onClose} />
        </>
    )
}

PaymentProcessingModal.propTypes = {isOpen: PropTypes.any}

export default StripePaymentConfirm
