/*
 * Copyright (c) 2023, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import React from 'react'
import PropTypes from 'prop-types'
import {FormattedMessage, FormattedNumber, useIntl} from 'react-intl'
import {useHistory, useRouteMatch} from 'react-router'
import {
    Box,
    Heading,
    Image,
    Stack,
    Badge,
    Flex,
    Button,
    Divider,
    Grid,
    SimpleGrid,
    Skeleton
} from '@salesforce/retail-react-app/app/components/shared/ui'
import {getCreditCardIcon} from '@salesforce/retail-react-app/app/utils/cc-utils'
import {useOrder, useProducts} from '@salesforce/commerce-sdk-react'
import Link from '@salesforce/retail-react-app/app/components/link'
import {ChevronLeftIcon} from '../../components/icons'
import OrderSummary from '../../components/order-summary'
import ItemVariantProvider from '@salesforce/retail-react-app/app/components/item-variant'
import CartItemVariantImage from '@salesforce/retail-react-app/app/components/item-variant/item-image'
import CartItemVariantName from '../../components/item-variant/item-name'
import CartItemVariantAttributes from '../../components/item-variant/item-attributes'
import CartItemVariantPrice from '@salesforce/retail-react-app/app/components/item-variant/item-price'
import {getAssetUrl} from '@salesforce/pwa-kit-react-sdk/ssr/universal/utils'
import {useCurrency} from '@salesforce/retail-react-app/app/hooks'

const onClient = typeof window !== 'undefined'

const OrderProducts = ({productItems, giftCertificateItems, currency}) => {
    const productItemsMap =
        productItems && productItems.length > 0
            ? productItems?.reduce((map, item) => ({...map, [item.productId]: item}), {})
            : {}
    const ids = Object.keys(productItemsMap).join(',') ?? ''
    const {data: {data: products} = {}, isLoading} = useProducts(
        {
            parameters: {
                ids: ids
            }
        },
        {
            enabled: !!ids && onClient
        }
    )

    const variants = products?.map((product) => {
        const productItem = productItemsMap[product.id]
        return {
            ...productItem,
            ...product,
            price: productItem.price
        }
    })

    return (
        <>
            {!isLoading &&
                variants?.map((variant, index) => {
                    return (
                        <Box
                            p={[4, 6]}
                            key={index}
                            border="1px solid"
                            borderColor="gray.100"
                            borderRadius="base"
                        >
                            <ItemVariantProvider variant={variant} currency={currency}>
                                <Flex width="full" alignItems="flex-start">
                                    <CartItemVariantImage width={['88px', 36]} mr={4} />
                                    <Stack spacing={1} marginTop="-3px" flex={1}>
                                        <CartItemVariantName />
                                        <Flex
                                            width="full"
                                            justifyContent="space-between"
                                            alignItems="flex-end"
                                        >
                                            <CartItemVariantAttributes
                                                includeQuantity
                                                currency={currency}
                                            />
                                            <CartItemVariantPrice currency={currency} />
                                        </Flex>
                                    </Stack>
                                </Flex>
                            </ItemVariantProvider>
                        </Box>
                    )
                })}

            {giftCertificateItems?.map((giftCertificate, index) => (
                <Box
                    p={[4, 6]}
                    key={`gift-${index}`}
                    border="1px solid"
                    borderColor="gray.100"
                    borderRadius="base"
                >
                    <Flex justifyContent={'space-between'} alignItems={'center'}>
                        <Flex spacing={1} alignItems={'center'}>
                            <Image
                                key={`gift-cert-${index}`}
                                boxSize="64px"
                                objectFit="cover"
                                src={getAssetUrl('static/img/gift-certificates-v1.png')}
                                alt="Gift Certificate"
                                marginRight="15px"
                            />
                            <Heading as="h2" pt={1} fontSize="sm" fontWeight="bold">
                                <FormattedMessage
                                    defaultMessage="Gift Certificate"
                                    id="account_order_detail.item.gift_certificate"
                                />
                            </Heading>
                        </Flex>
                        <Heading
                            as="h2"
                            fontWeight="bold"
                            fontSize="18px"
                            textAlign={'right'}
                            alignItems="baseline"
                            pt={1}
                        >
                            <FormattedNumber
                                style="currency"
                                currency={currency}
                                value={giftCertificate.amount}
                            />
                        </Heading>
                    </Flex>
                </Box>
            ))}
        </>
    )
}

OrderProducts.propTypes = {
    productItems: PropTypes.array.isRequired,
    giftCertificateItems: PropTypes.array,
    currency: PropTypes.string
}

const AccountOrderDetail = () => {
    const {params} = useRouteMatch()
    const history = useHistory()
    const {formatMessage, formatDate} = useIntl()
    const {currency: activeCurrency} = useCurrency()

    const {data: order, isLoading: isOrderLoading} = useOrder(
        {
            parameters: {orderNo: params.orderNo}
        },
        {
            enabled: onClient && !!params.orderNo
        }
    )
    const isLoading = isOrderLoading || !order
    const shipment = order?.shipments[0]
    const {shippingAddress, shippingMethod, shippingStatus, trackingNumber} = shipment || {}
    const paymentCard = order?.paymentInstruments[0]?.paymentCard
    const CardIcon = getCreditCardIcon(paymentCard?.cardType)
    const itemCount =
        (order?.productItems?.reduce((count, item) => item.quantity + count, 0) || 0) +
        (order?.giftCertificateItems?.length || 0)

    return (
        <Stack spacing={6} data-testid="account-order-details-page">
            <Stack>
                <Box>
                    <Button
                        as={Link}
                        to={'/account/orders'}
                        variant="link"
                        leftIcon={<ChevronLeftIcon />}
                        size="sm"
                        onClick={(e) => {
                            if (history.action === 'PUSH') {
                                e.preventDefault()
                                history.goBack()
                            }
                        }}
                    >
                        <FormattedMessage
                            defaultMessage="Back to Order History"
                            id="account_order_detail.link.back_to_history"
                        />
                    </Button>
                </Box>

                <Stack spacing={[1, 2]}>
                    <Heading as="h1" fontSize={['lg', '2xl']}>
                        <FormattedMessage
                            defaultMessage="Order Details"
                            id="account_order_detail.title.order_details"
                        />
                    </Heading>

                    {!isLoading ? (
                        <Stack
                            direction={['column', 'row']}
                            alignItems={['flex-start', 'center']}
                            spacing={[0, 3]}
                            divider={
                                <Divider
                                    visibility={{base: 'hidden', lg: 'visible'}}
                                    orientation={{lg: 'vertical'}}
                                    h={[0, 4]}
                                />
                            }
                        >
                            <Heading as="h2" pt={1} fontSize={['sm', 'md']}>
                                <FormattedMessage
                                    defaultMessage="Ordered: {date}"
                                    id="account_order_detail.label.ordered_date"
                                    values={{
                                        date: formatDate(new Date(order.creationDate), {
                                            year: 'numeric',
                                            day: 'numeric',
                                            month: 'short'
                                        })
                                    }}
                                />
                            </Heading>
                            <Stack direction="row" alignItems="center">
                                <Heading as="h2" pt={1} fontSize={['sm', 'md']}>
                                    <FormattedMessage
                                        defaultMessage="Order Number: {orderNumber}"
                                        id="account_order_detail.label.order_number"
                                        values={{orderNumber: order.orderNo}}
                                    />
                                </Heading>
                                <Badge colorScheme="green">{order.status}</Badge>
                            </Stack>
                        </Stack>
                    ) : (
                        <Skeleton h="20px" w="192px" />
                    )}
                </Stack>
            </Stack>

            <Box layerStyle="cardBordered">
                <Grid templateColumns={{base: '1fr', xl: '60% 1fr'}} gap={{base: 6, xl: 2}}>
                    <SimpleGrid columns={{base: 1, sm: 2}} columnGap={4} rowGap={5} py={{xl: 6}}>
                        {isLoading ? (
                            <>
                                <Stack>
                                    <Skeleton h="20px" w="84px" />
                                    <Skeleton h="20px" w="112px" />
                                    <Skeleton h="20px" w="56px" />
                                </Stack>
                                <Stack>
                                    <Skeleton h="20px" w="84px" />
                                    <Skeleton h="20px" w="56px" />
                                </Stack>
                                <Stack>
                                    <Skeleton h="20px" w="112px" />
                                    <Skeleton h="20px" w="84px" />
                                    <Skeleton h="20px" w="56px" />
                                </Stack>
                                <Stack>
                                    <Skeleton h="20px" w="60px" />
                                    <Skeleton h="20px" w="84px" />
                                    <Skeleton h="20px" w="56px" />
                                </Stack>
                            </>
                        ) : (
                            <>
                                <Stack spacing={1}>
                                    <Heading as="h2" pt={1} fontWeight="bold" fontSize="sm">
                                        <FormattedMessage
                                            defaultMessage="Shipping Method"
                                            id="account_order_detail.heading.shipping_method"
                                        />
                                    </Heading>
                                    <Box>
                                        <Heading
                                            as="h2"
                                            pt={1}
                                            fontSize="sm"
                                            textTransform="titlecase"
                                        >
                                            {
                                                {
                                                    not_shipped: formatMessage({
                                                        defaultMessage: 'Not shipped',
                                                        id: 'account_order_detail.shipping_status.not_shipped'
                                                    }),

                                                    part_shipped: formatMessage({
                                                        defaultMessage: 'Partially shipped',
                                                        id: 'account_order_detail.shipping_status.part_shipped'
                                                    }),
                                                    shipped: formatMessage({
                                                        defaultMessage: 'Shipped',
                                                        id: 'account_order_detail.shipping_status.shipped'
                                                    })
                                                }[shippingStatus]
                                            }
                                        </Heading>
                                        <Heading as="h2" pt={1} fontSize="sm">
                                            {shippingMethod.name}
                                        </Heading>
                                        <Heading as="h2" pt={1} fontSize="sm">
                                            <FormattedMessage
                                                defaultMessage="Tracking Number"
                                                id="account_order_detail.label.tracking_number"
                                            />
                                            :{' '}
                                            {trackingNumber ||
                                                formatMessage({
                                                    defaultMessage: 'Pending',
                                                    id: 'account_order_detail.label.pending_tracking_number'
                                                })}
                                        </Heading>
                                    </Box>
                                </Stack>
                                <Stack spacing={1}>
                                    <Heading as="h2" pt={1} fontWeight="bold" fontSize="sm">
                                        <FormattedMessage
                                            defaultMessage="Payment Method"
                                            id="account_order_detail.heading.payment_method"
                                        />
                                    </Heading>
                                    <Stack direction="row">
                                        {CardIcon && <CardIcon layerStyle="ccIcon" />}
                                        <Box>
                                            <Heading as="h2" pt={1} fontSize="sm">
                                                {paymentCard?.cardType}
                                            </Heading>
                                            <Stack direction="row">
                                                <Heading as="h2" pt={1} fontSize="sm">
                                                    &bull;&bull;&bull;&bull;{' '}
                                                    {paymentCard?.numberLastDigits}
                                                </Heading>
                                                <Heading as="h2" pt={1} fontSize="sm">
                                                    {paymentCard?.expirationMonth}/
                                                    {paymentCard?.expirationYear}
                                                </Heading>
                                            </Stack>
                                        </Box>
                                    </Stack>
                                </Stack>
                                <Stack spacing={1}>
                                    <Heading as="h2" pt={1} fontWeight="bold" fontSize="sm">
                                        <FormattedMessage
                                            defaultMessage="Shipping Address"
                                            id="account_order_detail.heading.shipping_address"
                                        />
                                    </Heading>
                                    <Box>
                                        <Heading as="h2" pt={1} fontSize="sm">
                                            {shippingAddress.firstName} {shippingAddress.lastName}
                                        </Heading>
                                        <Heading as="h2" pt={1} fontSize="sm">
                                            {shippingAddress.address1}
                                        </Heading>
                                        <Heading as="h2" pt={1} fontSize="sm">
                                            {shippingAddress.city}, {shippingAddress.stateCode}{' '}
                                            {shippingAddress.postalCode}
                                        </Heading>
                                        <Heading as="h2" pt={1} fontSize="sm">
                                            {shippingAddress.phone}
                                        </Heading>
                                    </Box>
                                </Stack>
                                <Stack spacing={1}>
                                    <Heading as="h2" pt={1} fontWeight="bold" fontSize="sm">
                                        <FormattedMessage
                                            defaultMessage="Billing Address"
                                            id="account_order_detail.heading.billing_address"
                                        />
                                    </Heading>
                                    <Box>
                                        <Heading as="h2" pt={1} fontSize="sm">
                                            {order.billingAddress.firstName}{' '}
                                            {order.billingAddress.lastName}
                                        </Heading>
                                        <Heading as="h2" pt={1} fontSize="sm">
                                            {order.billingAddress.address1}
                                        </Heading>
                                        <Heading as="h2" pt={1} fontSize="sm">
                                            {order.billingAddress.city},{' '}
                                            {order.billingAddress.stateCode}{' '}
                                            {order.billingAddress.postalCode}
                                        </Heading>
                                        <Heading as="h2" pt={1} fontSize="sm">
                                            {order.billingAddress.phone}
                                        </Heading>
                                    </Box>
                                </Stack>
                            </>
                        )}
                    </SimpleGrid>

                    {!isLoading ? (
                        <Box
                            py={{base: 6}}
                            px={{base: 6, xl: 8}}
                            background="gray.50"
                            borderRadius="base"
                        >
                            <OrderSummary basket={order} fontSize="sm" />
                        </Box>
                    ) : (
                        <Skeleton h="full" />
                    )}
                </Grid>
            </Box>

            <Stack spacing={4}>
                {!isLoading && (
                    <Heading as="h2" pt={1}>
                        <FormattedMessage
                            defaultMessage="{count} items"
                            values={{count: itemCount}}
                            id="account_order_detail.heading.num_of_items"
                        />
                    </Heading>
                )}

                <Stack spacing={4}>
                    {isLoading ? (
                        [1, 2, 3].map((i) => (
                            <Box
                                key={i}
                                p={[4, 6]}
                                border="1px solid"
                                borderColor="gray.100"
                                borderRadius="base"
                            >
                                <Flex width="full" align="flex-start">
                                    <Skeleton boxSize={['88px', 36]} mr={4} />

                                    <Stack spacing={2}>
                                        <Skeleton h="20px" w="112px" />
                                        <Skeleton h="20px" w="84px" />
                                        <Skeleton h="20px" w="140px" />
                                    </Stack>
                                </Flex>
                            </Box>
                        ))
                    ) : (
                        <OrderProducts
                            productItems={order.productItems}
                            giftCertificateItems={order.giftCertificateItems}
                            currency={activeCurrency || order.currency}
                        />
                    )}
                </Stack>
            </Stack>
        </Stack>
    )
}

AccountOrderDetail.getTemplateName = () => 'account-order-history'

export default AccountOrderDetail
