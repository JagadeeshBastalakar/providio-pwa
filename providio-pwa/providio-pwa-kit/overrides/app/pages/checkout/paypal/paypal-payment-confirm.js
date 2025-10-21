import React, {useEffect} from 'react'
import PropTypes from 'prop-types'
import {useShopperBasketsMutation, useShopperOrdersMutation} from '@salesforce/commerce-sdk-react'
import {useLocation} from 'react-router-dom'
import useNavigation from '@salesforce/retail-react-app/app/hooks/use-navigation'
import {useCurrentBasket} from '../../../hooks/use-current-basket'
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

const createPaymentInstrument = async ({basket, authResponse, addPaymentInstrumentToBasket}) => {
    if (!basket) throw new Error('Basket is required to add a payment instrument.')

    try {
        await addPaymentInstrumentToBasket({
            parameters: {basketId: basket.basketId},
            body: {
                paymentMethodId: 'PAYPAL',
                amount: parseFloat(authResponse?.amount?.value || '0')
            }
        })
    } catch (error) {
        console.error('Error adding payment instrument:', error)
        throw error
    }
}

const PayPalPaymentSubmit = () => {
    const {data: basket} = useCurrentBasket()
    const navigate = useNavigation()
    const {mutateAsync: addPaymentInstrumentToBasket} = useShopperBasketsMutation(
        'addPaymentInstrumentToBasket'
    )
    const {mutateAsync: updateCustomerForBasket} =
        useShopperBasketsMutation('updateCustomerForBasket')
    const {mutateAsync: updateShippingAddressForShipment} = useShopperBasketsMutation(
        'updateShippingAddressForShipment'
    )
    const {mutateAsync: updateBillingAddressForBasket} = useShopperBasketsMutation(
        'updateBillingAddressForBasket'
    )
    const {mutateAsync: createOrder} = useShopperOrdersMutation('createOrder')
    const {isOpen, onOpen, onClose} = useDisclosure()
    useEffect(() => {
        onOpen() // Open the modal on page load
    }, [onOpen])
    const location = useLocation()

    useEffect(() => {
        const handlePaymentUpdate = async (location) => {
            const {resp, isExpressPaypal} = location.state
            const purchaseUnits =
                resp.status === 'COMPLETED'
                    ? resp.purchase_units.length && resp.purchase_units[0]
                    : ''
            const authResponse =
                (purchaseUnits &&
                    purchaseUnits.payments.authorizations.length &&
                    purchaseUnits.payments.authorizations[0]) ||
                {}
            try {
                const paypalPaymentInstrument = basket?.paymentInstruments?.find(
                    (pi) => pi.paymentMethodId === 'PAYPAL'
                )

                if (isExpressPaypal) {
                    await updateCustomerForBasket({
                        parameters: {basketId: basket.basketId},
                        body: {email: resp?.payer?.email_address}
                    })
                }
                let paypalShippingAddress = purchaseUnits?.shipping?.address
                let [shippingFirstName, shippingLastName] =
                    purchaseUnits?.shipping?.name?.full_name?.split(' ') || []
                const paypalBillingAddress = resp?.payer?.address

                // copy billing as shippping for GC alone
                if (
                    basket?.giftCertificateItems?.length > 0 &&
                    basket?.productItems?.length < 0 &&
                    basket?.orderTotal > 0
                ) {
                    paypalShippingAddress = paypalBillingAddress
                    shippingFirstName = resp?.payer?.name?.given_name
                    shippingLastName = resp?.payer?.name?.surname
                }

                await updateShippingAddressForShipment({
                    parameters: {
                        basketId: basket.basketId,
                        shipmentId: 'me',
                        useAsBilling: false
                    },
                    body: {
                        address1: paypalShippingAddress?.address_line_1,
                        city: paypalShippingAddress?.admin_area_2,
                        countryCode: paypalShippingAddress?.country_code,
                        firstName: shippingFirstName,
                        lastName: shippingLastName,
                        postalCode: paypalShippingAddress?.postal_code,
                        stateCode: paypalShippingAddress?.admin_area_1
                    }
                })

                const billingAddressPayload = {
                    address1: paypalBillingAddress?.address_line_1,
                    city: paypalBillingAddress?.admin_area_2,
                    countryCode: paypalBillingAddress?.country_code,
                    firstName: resp?.payer?.name?.given_name,
                    lastName: resp?.payer?.name?.surname,
                    phone: resp?.payer?.phone?.phone_number?.national_number || '',
                    postalCode: paypalBillingAddress?.postal_code
                }
                await createPaymentInstrument({
                    basket,
                    authResponse,
                    paypalPaymentInstrument,
                    addPaymentInstrumentToBasket
                })

                // Only include `stateCode` if it exists
                if (paypalBillingAddress?.admin_area_1) {
                    billingAddressPayload.stateCode = paypalBillingAddress.admin_area_1
                }

                // Update the billing address
                await updateBillingAddressForBasket({
                    body: billingAddressPayload,
                    parameters: {basketId: basket.basketId}
                })
                const order = await createOrder({
                    body: {basketId: basket.basketId}
                })
                if (order) {
                    const paymentInstruemnts = order.paymentInstruments?.find(
                        (paymentInstrument) => {
                            return paymentInstrument.paymentMethodId === 'PAYPAL'
                        }
                    )
                    const orderStatusObject = {
                        orderNo: order.orderNo,
                        paymentInstrumentId: paymentInstruemnts.paymentInstrumentId,
                        paypalOrderID: resp?.id,
                        authorizedID: authResponse?.id,
                        isPaypalPaymentSelected: true
                    }
                    await handleOrderStatus(orderStatusObject)
                    navigate(`/confirmation/${order.orderNo}`)
                }
            } catch (error) {
                basket?.c_stripePaymentIntentID &&
                    navigate(`/checkout/stripe`, 'push', {
                        removePaypalPaymentInstruent: true,
                        error: error
                    })
                throw new Error('An unexpected error occurred', error)
            }
        }
        if (
            (basket?.giftCertificateItems?.length > 0 || basket?.productItems?.length > 0) &&
            basket?.orderTotal > 0
        ) {
            handlePaymentUpdate(location)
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

export default PayPalPaymentSubmit
