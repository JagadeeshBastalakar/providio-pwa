import React, {useMemo, useState, useEffect} from 'react'
import PropTypes from 'prop-types'
import {FormattedMessage} from 'react-intl'
// Chakra Components
import {
    AspectRatio,
    Box,
    Text,
    Flex,
    Modal,
    AlertIcon,
    Alert,
    ModalBody,
    ModalCloseButton,
    ModalContent,
    ModalOverlay,
    Divider,
    Button
} from '@salesforce/retail-react-app/app/components/shared/ui'
// Utilities
import {
    useUsid,
    useAccessToken,
    useShopperBasketsMutation,
    useShopperCustomersMutation,
    useShopperOrdersMutation
} from '@salesforce/commerce-sdk-react'
import {useAppOrigin} from '@salesforce/retail-react-app/app/hooks/use-app-origin'
import useNavigation from '@salesforce/retail-react-app/app/hooks/use-navigation'
import {useCurrentCustomer} from '@salesforce/retail-react-app/app/hooks/use-current-customer'
import {getPriceData} from '@salesforce/retail-react-app/app/utils/product-utils'
// Hooks
import {useCurrency} from '@salesforce/retail-react-app/app/hooks'
import useMultiSite from '@salesforce/retail-react-app/app/hooks/use-multi-site'
import GetStripePaymentIntent from '../../custom-api/payment-methods/stripe/get-payment-intent'
// Project Component
import DisplayPrice from '../../components/display-price'
import {findImageGroupBy} from '@salesforce/retail-react-app/app/utils/image-groups-utils'
import {getDisplayVariationValues} from '../../utils/product-utils'
import LoadingSpinner from '@salesforce/retail-react-app/app/components/loading-spinner'
// buyNow
import {deleteTempBasket} from '../../custom-api/basket/delete-temp-basket'
// stripe
import {camelCase, stripeCreateOrder} from '../../utils/stripe-utils'
import {
    confirmStripePaymentIntent,
    updateStripePaymentIntent
} from '../../custom-api/payment-methods/stripe/services/stripe-api-handler'
// Constants
import {buyNowShipTo, payWith, total, privacyPolicies, butNowProcessError} from '../../constants'

/**
 * A Modal that contains Buynow Product View
 */
const BuyNowModal = ({tempBasket, paymentDetails, variant, product, isOpen}) => {
    const {usid} = useUsid()
    const {currency} = useCurrency()
    const appOrigin = useAppOrigin()
    const navigate = useNavigation()
    const {site, buildUrl} = useMultiSite()
    const {data: customer} = useCurrentCustomer()
    const {getTokenWhenReady} = useAccessToken()
    const priceData = getPriceData(product)

    const [isLoading, setLoading] = useState(false)
    const [paymentIntentId, setPaymentIntentId] = useState('')
    const [isError, setIsError] = useState(false)

    const {firstName, lastName, addresses} = customer
    const address = addresses?.[0]
    const maskedDigits = '************'
    const paymentDetail = paymentDetails?.[0]

    const image = useMemo(
        () =>
            findImageGroupBy(product.imageGroups, {
                viewType: 'small',
                selectedVariationAttributes: variant.variationValues
            })?.images?.[0],
        [product.imageGroups, variant.variationValues]
    )

    const variationAttributeValues = useMemo(
        () => getDisplayVariationValues(product.variationAttributes, variant.variationValues),
        [product.variationAttributes, variant.variationValues]
    )

    const formattedAddress = useMemo(() => {
        if (!address) return ''
        const {address1, city, stateCode, postalCode, countryCode} = address
        return [address1, city, stateCode, postalCode, countryCode].filter(Boolean).join(', ')
    }, [address])

    const updateShippingAddressForShipment = useShopperBasketsMutation(
        'updateShippingAddressForShipment'
    )
    const updateBasket = useShopperBasketsMutation('updateBasket')
    const addPaymentInstrumentToBasket = useShopperBasketsMutation('addPaymentInstrumentToBasket')
    const updateCustomerMutation = useShopperCustomersMutation('updateCustomer')
    const updateBillingAddressForBasket = useShopperBasketsMutation('updateBillingAddressForBasket')
    const {mutateAsync: createOrder} = useShopperOrdersMutation('createOrder')

    useEffect(() => {
        const getPaymentIntent = async () => {
            try {
                const paymentIntentResult = await GetStripePaymentIntent(
                    tempBasket,
                    customer,
                    updateCustomerMutation,
                    currency,
                    site
                )
                if (paymentIntentResult?.error) {
                    throw new Error(
                        'Internal Error while creating payment intent',
                        paymentIntentResult?.error
                    )
                }
                setPaymentIntentId(paymentIntentResult?.paymentIntent?.id)
            } catch (error) {
                console.error('Error adding payment instrument:', error)
            }
        }
        getPaymentIntent()
    }, [paymentDetail, tempBasket])

    // Function Is Used to Handle BuyNow Cancle btn
    const handleBuyNowCancel = async () => {
        window.location.reload()
        await deleteTempBasket(getTokenWhenReady, tempBasket)
        console.log('temp basket deleted')
    }

    // Function is used to Handle BuyNow Place Order for Registered User
    const handleBuyNowPlaceOrder = async () => {
        setLoading(true)
        let result = {
            status: false
        }
        try {
            const onPaymentSubmit = async () => {
                const paymentInstrument = {
                    paymentMethodId: 'CREDIT_CARD',
                    amount: tempBasket?.orderTotal,
                    paymentCard: {
                        cardType:
                            paymentDetail?.card?.brand && camelCase(paymentDetail?.card?.brand),
                        maskedNumber: maskedDigits + paymentDetail?.card?.last4,
                        expirationMonth: paymentDetail?.card?.exp_month,
                        expirationYear: paymentDetail?.card?.exp_year
                    }
                }

                return addPaymentInstrumentToBasket.mutateAsync({
                    parameters: {basketId: tempBasket?.basketId},
                    body: paymentInstrument
                })
            }

            const createPaymentInstruemntResult = await onPaymentSubmit()
            if (createPaymentInstruemntResult) {
                // Updating Shipping Address for Basket
                const {address1, city, stateCode, postalCode, countryCode, phone} = address
                await updateShippingAddressForShipment.mutateAsync({
                    parameters: {
                        basketId: tempBasket?.basketId,
                        shipmentId: 'me',
                        useAsBilling: false
                    },
                    body: {
                        address1,
                        city,
                        countryCode,
                        firstName,
                        lastName,
                        phone,
                        postalCode,
                        stateCode
                    }
                })
                // Updating Billing Address for basket
                await updateBillingAddressForBasket.mutateAsync({
                    parameters: {basketId: tempBasket?.basketId},
                    body: {
                        address1,
                        city,
                        countryCode,
                        firstName,
                        lastName,
                        phone,
                        postalCode,
                        stateCode
                    }
                })
                await updateBasket.mutateAsync({
                    parameters: {basketId: tempBasket?.basketId},
                    body: {
                        c_stripePaymentMethodID: paymentDetail?.id,
                        c_stripePaymentIntentID: paymentIntentId
                    }
                })
                result.status = true
            }
        } catch (error) {
            setLoading(false)
            setIsError(true)
            console.log('Error on Basket Updation BuyNow:', error)
        }

        try {
            if (result?.status) {
                const order = await stripeCreateOrder(usid, tempBasket, createOrder)
                if (order) {
                    // update payment Intent with order number
                    const paymentIntentId = order?.c_stripePaymentIntentID
                    const paymentMethodId = order?.c_stripePaymentMethodID
                    const result = await updateStripePaymentIntent(order?.orderNo, paymentIntentId)
                    if (result?.updatePaymentResult?.status === 'requires_payment_method') {
                        const confirmationUrl = `${appOrigin}${buildUrl('/checkout/confirmation')}`
                        // confirm stripe payment intent
                        const result = await confirmStripePaymentIntent(
                            paymentIntentId,
                            paymentMethodId,
                            confirmationUrl
                        )
                        if (result?.paymentConfirmResult?.status === 'succeeded') {
                            setLoading(false)
                            // redirect to order confirmation
                            navigate(`/checkout/confirmation/${order.orderNo}`)
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Error processing payment:', error)
            setLoading(false)
            setIsError(true)
        }
    }

    return (
        <Modal size="3xl" isOpen={isOpen} onClose={handleBuyNowCancel}>
            <ModalOverlay />
            <ModalContent containerProps={{'data-testid': 'buynow-view-modal'}}>
                <ModalCloseButton />
                <ModalBody pb={8} bg="white" paddingBottom={6} marginTop={6}>
                    <Box>
                        {isLoading && <LoadingSpinner />}
                        {isError && (
                            <Alert status="error">
                                <AlertIcon />
                                <FormattedMessage {...butNowProcessError} />
                            </Alert>
                        )}
                        <Flex
                            key={variant.productId}
                            justifyContent="space-between"
                            py={4}
                            borderBottomWidth={{base: '1px', lg: '0px'}}
                            borderColor="gray.200"
                            borderStyle="solid"
                            data-testid="product-added"
                        >
                            <Flex gridGap="4">
                                <Box w="24" flex="none">
                                    <AspectRatio ratio="1">
                                        <img src={image.link} alt={image.alt} />
                                    </AspectRatio>
                                </Box>
                                <Box>
                                    <Text fontWeight="700">{product.name}</Text>
                                    <Box color="gray.600" fontSize="sm" fontWeight="400">
                                        {Object.entries(variationAttributeValues).map(
                                            ([name, value]) => (
                                                <Text key={value}>
                                                    {name}: {value}
                                                </Text>
                                            )
                                        )}
                                    </Box>
                                </Box>
                            </Flex>
                        </Flex>
                        <Divider />
                        <Box>
                            <Flex
                                gridGap="4"
                                py={4}
                                borderBottomWidth={{base: '1px', lg: '0px'}}
                                borderColor="gray.200"
                                borderStyle="solid"
                            >
                                <Box w="24" flex="none">
                                    <Text>
                                        <FormattedMessage {...buyNowShipTo} />
                                    </Text>
                                </Box>
                                <Box>
                                    <Text fontWeight="700">{address?.fullName}</Text>
                                    <Text fontWeight="400" color="gray.600">
                                        {formattedAddress}
                                    </Text>
                                </Box>
                            </Flex>
                        </Box>
                        <Divider />
                        <Box>
                            <Flex
                                key={variant.productId}
                                justifyContent="space-between"
                                py={4}
                                borderBottomWidth={{base: '1px', lg: '0px'}}
                                borderColor="gray.200"
                                borderStyle="solid"
                                data-testid="product-added"
                            >
                                <Flex gridGap="4">
                                    <Box w="24" flex="none">
                                        <Text>
                                            <FormattedMessage {...payWith} />
                                        </Text>
                                    </Box>
                                    <Box>
                                        <Text>
                                            {paymentDetail?.card?.brand} {maskedDigits}
                                            {paymentDetail?.card?.last4}
                                        </Text>
                                    </Box>
                                </Flex>
                            </Flex>
                        </Box>
                        <Divider />
                        <Box>
                            <Flex
                                key={variant.productId}
                                justifyContent="space-between"
                                py={4}
                                borderBottomWidth={{base: '1px', lg: '0px'}}
                                borderColor="gray.200"
                                borderStyle="solid"
                                data-testid="product-added"
                            >
                                <Flex gridGap="4">
                                    <Box w="24" flex="none">
                                        <Text>
                                            <FormattedMessage {...total} />
                                        </Text>
                                    </Box>
                                    <Box>
                                        <DisplayPrice
                                            priceData={priceData}
                                            currency={
                                                site?.l10n?.defaultCurrency || product?.currency
                                            }
                                        />
                                    </Box>
                                </Flex>
                            </Flex>
                        </Box>
                        <Text pb={3}>
                            <FormattedMessage {...privacyPolicies} />
                        </Text>
                        <Divider />
                        <Box pt={3}>
                            <Flex justifyContent="flex-end">
                                <Button onClick={handleBuyNowCancel} mr={4}>
                                    <FormattedMessage
                                        defaultMessage="Cancel"
                                        id="buynow.info.cancel"
                                    />
                                </Button>
                                <Button onClick={handleBuyNowPlaceOrder}>
                                    <FormattedMessage
                                        defaultMessage="Place Order"
                                        id="buynow.info.place_order"
                                    />
                                </Button>
                            </Flex>
                        </Box>
                    </Box>
                </ModalBody>
            </ModalContent>
        </Modal>
    )
}

BuyNowModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onOpen: PropTypes.func,
    onClose: PropTypes.func.isRequired,
    paymentDetails: PropTypes.object.isRequired,
    tempBasket: PropTypes.object.isRequired,
    variant: PropTypes.object.isRequired,
    product: PropTypes.object.isRequired,
    actionButtons: PropTypes.node,
    onModalClose: PropTypes.func
}

export default BuyNowModal
