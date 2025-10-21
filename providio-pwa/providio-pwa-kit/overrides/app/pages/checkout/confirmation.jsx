/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React, {Fragment, useEffect} from 'react'
import {FormattedMessage, FormattedNumber} from 'react-intl'
import {useForm} from 'react-hook-form'
import {useParams} from 'react-router-dom'
// Chakra Components
import {
    Box,
    Button,
    Container,
    Flex,
    Heading,
    Image,
    SimpleGrid,
    Spacer,
    Stack,
    Text,
    Alert,
    AlertIcon,
    Divider
} from '@salesforce/retail-react-app/app/components/shared/ui'
// hooks
import useNavigation from '@salesforce/retail-react-app/app/hooks/use-navigation'
import {useOrder, useProducts, useAuthHelper, AuthHelpers} from '@salesforce/commerce-sdk-react'
import {useCurrency} from '@salesforce/retail-react-app/app/hooks'
import {useCurrentCustomer} from '@salesforce/retail-react-app/app/hooks/use-current-customer'
// Project Components
import Link from '@salesforce/retail-react-app/app/components/link'
import AddressDisplay from '../../components/address-display'
import PostCheckoutRegistrationFields from '@salesforce/retail-react-app/app/components/forms/post-checkout-registration-fields'
import PromoPopover from '@salesforce/retail-react-app/app/components/promo-popover'
import ItemVariantProvider from '@salesforce/retail-react-app/app/components/item-variant'
import CartItemVariantImage from '@salesforce/retail-react-app/app/components/item-variant/item-image'
import CartItemVariantName from '../../components/item-variant/item-name'
import CartItemVariantAttributes from '../../components/item-variant/item-attributes'
import CartItemVariantPrice from '@salesforce/retail-react-app/app/components/item-variant/item-price'
// utils
import {getCreditCardIcon} from '@salesforce/retail-react-app/app/utils/cc-utils'
// constants
import {API_ERROR_MESSAGE} from '../../constants'
import {getAssetUrl} from '@salesforce/pwa-kit-react-sdk/ssr/universal/utils'
// google service
import {useGoogleServices} from '../../google-services/hooks/use-google-services'
import {purchase} from '../../google-services/checkout/purchase'

const onClient = typeof window !== 'undefined'

const CheckoutConfirmation = () => {
    const {orderNo} = useParams()
    const navigate = useNavigation()
    const {data: customer} = useCurrentCustomer()
    const register = useAuthHelper(AuthHelpers.Register)
    const {data: order} = useOrder(
        {
            parameters: {orderNo}
        },
        {
            enabled: !!orderNo && onClient
        }
    )
    const {currency} = useCurrency()
    const itemIds = order?.productItems?.map((item) => item.productId)
    const {data: products} = useProducts({parameters: {ids: itemIds?.join(',')}})
    const productItemsMap = products?.data.reduce((map, item) => ({...map, [item.id]: item}), {})
    const form = useForm()

    // remove local storage data
    useEffect(() => {
        if (typeof window !== 'undefined') {
            delete localStorage.removeItem('tempBasket')
        }
    }, [])

    /************** Google Services ****************/
    const {addEvent, addLayer, gaMeasurementID, gtmID} = useGoogleServices()
    useEffect(() => {
        if ((gaMeasurementID || gtmID) && order?.productItems) {
            const addPurchase = async () => {
                await purchase(order, gaMeasurementID, gtmID, addEvent, addLayer)
            }
            addPurchase()
        }
    }, [gaMeasurementID, gtmID, order])

    useEffect(() => {
        form.reset({
            email: order?.customerInfo?.email || '',
            password: '',
            firstName: order?.billingAddress?.firstName,
            lastName: order?.billingAddress?.lastName
        })
    }, [order])

    if (!order || !order.orderNo) {
        return null
    }

    const ccPaymentInstrument = order?.paymentInstruments?.find(
        (pi) => pi?.paymentMethodId === 'CREDIT_CARD'
    )
    const CardIcon = getCreditCardIcon(ccPaymentInstrument?.paymentCard?.cardType)

    const submitForm = async (data) => {
        try {
            const body = {
                customer: {
                    firstName: data.firstName,
                    lastName: data.lastName,
                    email: data.email,
                    login: data.email
                },
                password: data.password
            }
            await register.mutateAsync(body)

            navigate(`/account`)
        } catch (error) {
            if (!error.response) {
                form.setError('global', {type: 'manual', message: API_ERROR_MESSAGE})
                return
            }
            const json = await error.response.json()

            const existingAccountMessage = (
                <Fragment>
                    <FormattedMessage
                        defaultMessage="This email already has an account."
                        id="checkout_confirmation.message.already_has_account"
                    />
                    &nbsp;
                    <Link to="/login" color="blue.600">
                        <FormattedMessage
                            defaultMessage="Log in here"
                            id="checkout_confirmation.link.login"
                        />
                    </Link>
                </Fragment>
            )

            const message = /the login is already in use/i.test(json.detail)
                ? existingAccountMessage
                : API_ERROR_MESSAGE

            form.setError('global', {type: 'manual', message})
        }
    }

    const totalGiftCertificateAmount =
        order.paymentInstruments
            ?.filter((pi) => pi.paymentMethodId === 'GIFT_CERTIFICATE')
            ?.reduce((total, gc) => total + gc.amount, 0) || 0

    const adjustedOrderTotal = order.orderTotal - totalGiftCertificateAmount

    return (
        <Box className="page-color-inverted-theme">
            <Container
                maxWidth="container.md"
                py={{base: 7, md: 16}}
                px={{base: 0, md: 4}}
                data-testid="sf-checkout-confirmation-container"
            >
                <Stack spacing={4}>
                    <Box layerStyle="card" rounded={[0, 0, 'base']} px={[4, 4, 6]} py={[6, 6, 8]}>
                        <Stack spacing={6}>
                            <Heading align="center" fontSize={['2xl']}>
                                <FormattedMessage
                                    defaultMessage="Thank you for your order!"
                                    id="checkout_confirmation.heading.thank_you_for_order"
                                />
                            </Heading>

                            <Box>
                                <Container variant="form">
                                    <Stack spacing={3}>
                                        <Text align="center">
                                            <FormattedMessage
                                                defaultMessage="Order Number"
                                                id="checkout_confirmation.label.order_number"
                                            />
                                            :{' '}
                                            <Text as="span" fontWeight="bold">
                                                {order.orderNo}
                                            </Text>
                                        </Text>
                                        <Text align="center">
                                            <FormattedMessage
                                                defaultMessage="We will send an email to <b>{email}</b> with your confirmation number and receipt shortly."
                                                id="checkout_confirmation.message.will_email_shortly"
                                                values={{
                                                    b: (chunks) => <b>{chunks}</b>,
                                                    email: order.customerInfo.email
                                                }}
                                            />
                                        </Text>

                                        <Spacer />

                                        <Button as={Link} href="/" variant="outline">
                                            <FormattedMessage
                                                defaultMessage="Continue Shopping"
                                                id="checkout_confirmation.link.continue_shopping"
                                            />
                                        </Button>
                                    </Stack>
                                </Container>
                            </Box>
                        </Stack>
                    </Box>

                    {customer.isGuest && (
                        <Box
                            layerStyle="card"
                            rounded={[0, 0, 'base']}
                            px={[4, 4, 6]}
                            py={[6, 6, 8]}
                        >
                            <Container variant="form">
                                <Heading fontSize="lg" marginBottom={6}>
                                    <FormattedMessage
                                        defaultMessage="Create an account for faster checkout"
                                        id="checkout_confirmation.heading.create_account"
                                    />
                                </Heading>

                                <form onSubmit={form.handleSubmit(submitForm)}>
                                    <Stack spacing={4}>
                                        {form.formState.errors?.global && (
                                            <Alert status="error">
                                                <AlertIcon />
                                                {form.formState.errors.global.message}
                                            </Alert>
                                        )}

                                        <PostCheckoutRegistrationFields form={form} />

                                        <Button
                                            type="submit"
                                            width="full"
                                            onClick={() => form.clearErrors('global')}
                                            isLoading={form.formState.isSubmitting}
                                        >
                                            <FormattedMessage
                                                defaultMessage="Create Account"
                                                id="checkout_confirmation.button.create_account"
                                            />
                                        </Button>
                                    </Stack>
                                </form>
                            </Container>
                        </Box>
                    )}

                    {(order?.giftCertificateItems?.length === 0 ||
                        order?.productItems?.length > 0) && (
                        <Box
                            layerStyle="card"
                            rounded={[0, 0, 'base']}
                            px={[4, 4, 6]}
                            py={[6, 6, 8]}
                        >
                            <Container variant="form">
                                <Stack spacing={6}>
                                    <Heading fontSize="lg">
                                        <FormattedMessage
                                            defaultMessage="Delivery Details"
                                            id="checkout_confirmation.heading.delivery_details"
                                        />
                                    </Heading>

                                    <SimpleGrid columns={[1, 1, 2]} spacing={6}>
                                        <Stack spacing={1}>
                                            <Heading as="h3" fontSize="sm">
                                                <FormattedMessage
                                                    defaultMessage="Shipping Address"
                                                    id="checkout_confirmation.heading.shipping_address"
                                                />
                                            </Heading>
                                            <AddressDisplay
                                                address={order.shipments[0].shippingAddress}
                                            />
                                        </Stack>

                                        <Stack spacing={1}>
                                            <Heading as="h3" fontSize="sm">
                                                <FormattedMessage
                                                    defaultMessage="Shipping Method"
                                                    id="checkout_confirmation.heading.shipping_method"
                                                />
                                            </Heading>
                                            <Box>
                                                <Text>
                                                    {order.shipments[0].shippingMethod.name}
                                                </Text>
                                                <Text>
                                                    {order.shipments[0].shippingMethod.description}
                                                </Text>
                                            </Box>
                                        </Stack>
                                    </SimpleGrid>
                                </Stack>
                            </Container>
                        </Box>
                    )}

                    <Box layerStyle="card" rounded={[0, 0, 'base']} px={[4, 4, 6]} py={[6, 6, 8]}>
                        <Container variant="form">
                            <Stack spacing={6}>
                                <Heading fontSize="lg">
                                    <FormattedMessage
                                        defaultMessage="Order Summary"
                                        id="checkout_confirmation.heading.order_summary"
                                    />
                                </Heading>

                                <Stack spacing={4}>
                                    <Text>
                                        <FormattedMessage
                                            description="# item(s) in order"
                                            defaultMessage="{itemCount, plural, =0 {0 items} one {# item} other {# items}}"
                                            values={{
                                                itemCount:
                                                    (order.productItems?.reduce(
                                                        (a, b) => a + b.quantity,
                                                        0
                                                    ) ?? 0) +
                                                    (order?.giftCertificateItems?.length || 0)
                                            }}
                                            id="checkout_confirmation.message.num_of_items_in_order"
                                        />
                                    </Text>

                                    <Stack spacing={5} align="flex-start">
                                        <Stack
                                            spacing={5}
                                            align="flex-start"
                                            width="full"
                                            divider={<Divider />}
                                        >
                                            {order.productItems?.map((product, idx) => {
                                                const productDetail =
                                                    productItemsMap?.[product.productId] || {}
                                                const variant = {
                                                    ...product,
                                                    ...productDetail,
                                                    price: product.price
                                                }

                                                return (
                                                    <ItemVariantProvider
                                                        key={product.productId}
                                                        index={idx}
                                                        variant={variant}
                                                    >
                                                        <Flex width="full" alignItems="flex-start">
                                                            <CartItemVariantImage
                                                                width="80px"
                                                                mr={2}
                                                            />
                                                            <Stack
                                                                spacing={1}
                                                                marginTop="-3px"
                                                                flex={1}
                                                            >
                                                                <CartItemVariantName />
                                                                <Flex
                                                                    width="full"
                                                                    justifyContent="space-between"
                                                                    alignItems="flex-end"
                                                                >
                                                                    <CartItemVariantAttributes
                                                                        includeQuantity
                                                                    />
                                                                    <CartItemVariantPrice
                                                                        currency={currency}
                                                                    />
                                                                </Flex>
                                                            </Stack>
                                                        </Flex>
                                                    </ItemVariantProvider>
                                                )
                                            })}

                                            {order?.giftCertificateItems?.map((gcLineItem) => {
                                                return (
                                                    <>
                                                        <Flex width="full" alignItems="flex-start">
                                                            <Image
                                                                boxSize="64px"
                                                                objectFit="cover"
                                                                src={getAssetUrl(
                                                                    'static/img/gift-certificates-v1.png'
                                                                )}
                                                                alt="Gift Certificates"
                                                                marginRight="15px"
                                                            />
                                                            <Stack
                                                                spacing={1}
                                                                marginTop="-3px"
                                                                flex={1}
                                                            >
                                                                <Text
                                                                    fontWeight="bold"
                                                                    color="black.600"
                                                                >
                                                                    <FormattedMessage
                                                                        defaultMessage="Gift Certificate"
                                                                        id="heading.giftcertificate"
                                                                    />
                                                                </Text>

                                                                <Flex
                                                                    width="full"
                                                                    justifyContent="space-between"
                                                                    alignItems="flex-end"
                                                                >
                                                                    <Text>Quantity : 1</Text>
                                                                    <Text
                                                                        fontWeight="bold"
                                                                        color="black.600"
                                                                    >
                                                                        <FormattedNumber
                                                                            style="currency"
                                                                            currency={
                                                                                order?.currency
                                                                            }
                                                                            value={
                                                                                gcLineItem.amount
                                                                            }
                                                                        />
                                                                    </Text>
                                                                </Flex>
                                                            </Stack>
                                                        </Flex>
                                                    </>
                                                )
                                            })}
                                        </Stack>

                                        <Stack w="full" py={4} borderY="1px" borderColor="gray.200">
                                            <Flex justify="space-between">
                                                <Text fontWeight="bold">
                                                    <FormattedMessage
                                                        defaultMessage="Subtotal"
                                                        id="checkout_confirmation.label.subtotal"
                                                    />
                                                </Text>
                                                <Text fontWeight="bold">
                                                    <FormattedNumber
                                                        style="currency"
                                                        currency={order?.currency}
                                                        value={
                                                            order?.productSubTotal +
                                                            (order?.giftCertificateItems?.reduce(
                                                                (total, item) =>
                                                                    total + item.amount,
                                                                0
                                                            ) || 0)
                                                        }
                                                    />
                                                </Text>
                                            </Flex>
                                            {order.orderPriceAdjustments?.map((adjustment) => (
                                                <Flex
                                                    justify="space-between"
                                                    key={adjustment.priceAdjustmentId}
                                                >
                                                    <Text>{adjustment.itemText}</Text>
                                                    <Text color="green.500">
                                                        <FormattedNumber
                                                            style="currency"
                                                            currency={order?.currency}
                                                            value={adjustment.price}
                                                        />
                                                    </Text>
                                                </Flex>
                                            ))}
                                            <Flex justify="space-between">
                                                <Flex alignItems="center">
                                                    <Text lineHeight={1}>
                                                        <FormattedMessage
                                                            defaultMessage="Shipping"
                                                            id="checkout_confirmation.label.shipping"
                                                        />
                                                        {order.shippingItems[0].priceAdjustments
                                                            ?.length > 0 && (
                                                            <Text as="span" ml={1}>
                                                                (
                                                                <FormattedMessage
                                                                    defaultMessage="Promotion applied"
                                                                    id="checkout_confirmation.label.promo_applied"
                                                                />
                                                                )
                                                            </Text>
                                                        )}
                                                    </Text>
                                                    {order.shippingItems?.[0]?.priceAdjustments
                                                        ?.length > 0 && (
                                                        <PromoPopover ml={2}>
                                                            <Stack>
                                                                {order.shippingItems[0].priceAdjustments?.map(
                                                                    (adjustment) => (
                                                                        <Text
                                                                            key={
                                                                                adjustment.priceAdjustmentId
                                                                            }
                                                                            fontSize="sm"
                                                                        >
                                                                            {adjustment.itemText}
                                                                        </Text>
                                                                    )
                                                                )}
                                                            </Stack>
                                                        </PromoPopover>
                                                    )}
                                                </Flex>

                                                {order.shippingItems[0].priceAdjustments?.some(
                                                    ({appliedDiscount}) =>
                                                        appliedDiscount?.type === 'free'
                                                ) ? (
                                                    <Text
                                                        as="span"
                                                        color="green.500"
                                                        textTransform="uppercase"
                                                    >
                                                        <FormattedMessage
                                                            defaultMessage="Free"
                                                            id="checkout_confirmation.label.free"
                                                        />
                                                    </Text>
                                                ) : (
                                                    <Text>
                                                        <FormattedNumber
                                                            value={order.shippingTotal}
                                                            style="currency"
                                                            currency={order.currency}
                                                        />
                                                    </Text>
                                                )}
                                            </Flex>
                                            <Flex justify="space-between">
                                                <Text>
                                                    <FormattedMessage
                                                        defaultMessage="Tax"
                                                        id="checkout_confirmation.label.tax"
                                                    />
                                                </Text>
                                                <Text>
                                                    <FormattedNumber
                                                        value={order.taxTotal}
                                                        style="currency"
                                                        currency={order.currency}
                                                    />
                                                </Text>
                                            </Flex>
                                            {order?.paymentInstruments?.some(
                                                (pi) => pi.paymentMethodId === 'GIFT_CERTIFICATE'
                                            ) && (
                                                <Flex justify="space-between">
                                                    <Text>
                                                        <FormattedMessage
                                                            defaultMessage="Gift Certificate"
                                                            id="checkout_confirmation.gift.certificate"
                                                        />
                                                    </Text>
                                                    <Text>
                                                        -{' '}
                                                        <FormattedNumber
                                                            value={order.paymentInstruments
                                                                .filter(
                                                                    (pi) =>
                                                                        pi.paymentMethodId ===
                                                                        'GIFT_CERTIFICATE'
                                                                )
                                                                .reduce(
                                                                    (total, gc) =>
                                                                        total + gc.amount,
                                                                    0
                                                                )}
                                                            style="currency"
                                                            currency={order.currency}
                                                        />
                                                    </Text>
                                                </Flex>
                                            )}
                                        </Stack>

                                        <Flex w="full" justify="space-between">
                                            <Text fontWeight="bold">
                                                <FormattedMessage
                                                    defaultMessage="Order Total"
                                                    id="checkout_confirmation.label.order_total"
                                                />
                                            </Text>
                                            <Text fontWeight="bold">
                                                <FormattedNumber
                                                    style="currency"
                                                    currency={order?.currency}
                                                    value={adjustedOrderTotal}
                                                />
                                            </Text>
                                        </Flex>
                                    </Stack>
                                </Stack>
                            </Stack>
                        </Container>
                    </Box>

                    <Box layerStyle="card" rounded={[0, 0, 'base']} px={[4, 4, 6]} py={[6, 6, 8]}>
                        <Container variant="form">
                            <Stack spacing={6}>
                                <Heading fontSize="lg">
                                    <FormattedMessage
                                        defaultMessage="Payment Details"
                                        id="checkout_confirmation.heading.payment_details"
                                    />
                                </Heading>

                                <SimpleGrid columns={[1, 1, 2]} spacing={6}>
                                    <Stack spacing={1}>
                                        <Heading as="h3" fontSize="sm">
                                            <FormattedMessage
                                                defaultMessage="Billing Address"
                                                id="checkout_confirmation.heading.billing_address"
                                            />
                                        </Heading>
                                        <AddressDisplay address={order.billingAddress} />
                                    </Stack>

                                    <Stack spacing={2}>
                                        <Heading as="h3" fontSize="sm">
                                            <FormattedMessage
                                                defaultMessage="Payment Method"
                                                id="checkout_confirmation.heading.payment_method"
                                            />
                                        </Heading>

                                        <Stack direction="row" alignItems="center">
                                            {CardIcon && <CardIcon layerStyle="ccIcon" />}

                                            {ccPaymentInstrument?.paymentMethodId ===
                                                'CREDIT_CARD' && (
                                                <>
                                                    <Text>
                                                        &bull;&bull;&bull;&bull;{' '}
                                                        {
                                                            ccPaymentInstrument.paymentCard
                                                                ?.numberLastDigits
                                                        }
                                                    </Text>
                                                    <Text>
                                                        {
                                                            ccPaymentInstrument.paymentCard
                                                                ?.expirationMonth
                                                        }{' '}
                                                        /
                                                        {
                                                            ccPaymentInstrument.paymentCard
                                                                ?.expirationYear
                                                        }
                                                    </Text>
                                                </>
                                            )}
                                        </Stack>
                                        <Stack direction="row" alignItems="center">
                                            {[
                                                ...new Set(
                                                    order?.paymentInstruments
                                                        ?.filter(
                                                            (pi) =>
                                                                pi.paymentMethodId !== 'CREDIT_CARD'
                                                        )
                                                        ?.map((pi) => pi.paymentMethodId)
                                                )
                                            ].map((method, index) => (
                                                <Text key={index}>{method}</Text>
                                            ))}
                                        </Stack>
                                    </Stack>
                                </SimpleGrid>
                            </Stack>
                        </Container>
                    </Box>
                </Stack>
            </Container>
        </Box>
    )
}

export default CheckoutConfirmation
