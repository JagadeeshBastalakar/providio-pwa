import React, {useEffect, useState} from 'react'
import PropTypes from 'prop-types'
import {FormattedMessage, FormattedNumber, useIntl} from 'react-intl'
import {useParams, useLocation} from 'react-router-dom'

import {
    Box,
    Heading,
    Image,
    Stack,
    Badge,
    Flex,
    Divider,
    Grid,
    SimpleGrid,
    Skeleton
} from '@salesforce/retail-react-app/app/components/shared/ui'
import {getCreditCardIcon} from '@salesforce/retail-react-app/app/utils/cc-utils'
import {useProducts} from '@salesforce/commerce-sdk-react'
import OrderSummary from '../../components/order-summary'
import ItemVariantProvider from '@salesforce/retail-react-app/app/components/item-variant'
import CartItemVariantImage from '@salesforce/retail-react-app/app/components/item-variant/item-image'
import CartItemVariantName from '../../components/item-variant/item-name'
import CartItemVariantAttributes from '../../components/item-variant/item-attributes'
import CartItemVariantPrice from '@salesforce/retail-react-app/app/components/item-variant/item-price'
import {getAssetUrl} from '@salesforce/pwa-kit-react-sdk/ssr/universal/utils'
import {useCurrency} from '@salesforce/retail-react-app/app/hooks'
import logger from '@salesforce/retail-react-app/app/utils/logger-instance'
import {useAccessToken} from '@salesforce/commerce-sdk-react'
import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'
import {parseObjectToCamelCase} from '../../utils/convertToCamelCase'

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

const GuestOrderDetail = () => {
    const {orderNo} = useParams()
    const location = useLocation()
    const {getTokenWhenReady} = useAccessToken()

    const {formatMessage, formatDate} = useIntl()
    const {currency: activeCurrency} = useCurrency()
    const {orderEmail, billingPostalCode} = location.state || {}
    const [orderData, setOrderData] = useState(null)
    const [isLoading, setLoadStatus] = useState(true)
    const order = orderData || {}
    const shipment = order?.shipments?.[0]
    const paymentCard = order?.paymentInstruments?.[0]?.paymentCard
    const CardIcon = getCreditCardIcon(paymentCard?.cardType)
    const itemCount =
        (order?.productItems?.reduce((count, item) => item.quantity + count, 0) || 0) +
        (order?.gift_CertificateItems?.length || 0)

    useEffect(() => {
        const fetchOrder = async () => {
            try {
                const token = await getTokenWhenReady()
                const reqBody = {
                    c_orderNo: orderNo,
                    c_email: orderEmail,
                    c_postalCode: billingPostalCode
                }
                const queryParams = new URLSearchParams(reqBody).toString()

                const response = await fetch(`${getAppOrigin()}/guestOrderLookUp?${queryParams}`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    }
                })

                const data = await response.json()

                if (data?.error) {
                    logger.log('Error while fetching custom objects:', data?.error)
                } else {
                    setLoadStatus(data?.order?.length > 0)
                    const order = parseObjectToCamelCase(data?.order)
                    setOrderData(order)
                }
            } catch (err) {
                logger.log('Unexpected error:', err)
            }
        }

        if (orderNo && orderEmail && billingPostalCode) {
            fetchOrder()
        }
    }, [orderNo, orderEmail, billingPostalCode])

    return (
        <Box bg="#f3f3f3" minH="100vh" py={6} px={10}>
            <Stack spacing={6} data-testid="account-order-details-page">
                <Stack color="gray.900">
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
                                            date:
                                                order?.creationDate &&
                                                !isNaN(new Date(order.creationDate))
                                                    ? formatDate(new Date(order.creationDate), {
                                                          year: 'numeric',
                                                          day: 'numeric',
                                                          month: 'short'
                                                      })
                                                    : 'N/A'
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

                <Box layerStyle="cardBordered" color="gray.900">
                    <Grid templateColumns={{base: '1fr', xl: '60% 1fr'}} gap={{base: 6, xl: 2}}>
                        <SimpleGrid
                            columns={{base: 1, sm: 2}}
                            columnGap={4}
                            rowGap={5}
                            py={{xl: 6}}
                        >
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
                                                    }[shipment?.shippingStatus]
                                                }
                                            </Heading>
                                            <Heading as="h2" pt={1} fontSize="sm">
                                                {shipment?.shippingMethod?.name}
                                            </Heading>
                                            <Heading as="h2" pt={1} fontSize="sm">
                                                <FormattedMessage
                                                    defaultMessage="Tracking Number"
                                                    id="account_order_detail.label.tracking_number"
                                                />
                                                :{' '}
                                                {shipment?.trackingNumber ||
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
                                                {shipment?.shippingAddress?.firstName}{' '}
                                                {shipment?.shippingAddress?.lastName}
                                            </Heading>
                                            <Heading as="h2" pt={1} fontSize="sm">
                                                {shipment?.shippingAddress?.address1}
                                            </Heading>
                                            <Heading as="h2" pt={1} fontSize="sm">
                                                {shipment?.shippingAddress?.city},{' '}
                                                {shipment?.shippingAddress?.stateCode}{' '}
                                                {shipment?.shippingAddress?.postalCode}
                                            </Heading>
                                            <Heading as="h2" pt={1} fontSize="sm">
                                                {shipment?.shippingAddress?.phone}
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
                                                {order?.billingAddress?.firstName}{' '}
                                                {order?.billingAddress?.lastName}
                                            </Heading>
                                            <Heading as="h2" pt={1} fontSize="sm">
                                                {order?.billingAddress?.address1}
                                            </Heading>
                                            <Heading as="h2" pt={1} fontSize="sm">
                                                {order?.billingAddress?.city},{' '}
                                                {order?.billingAddress?.stateCode}{' '}
                                                {order?.billing_address?.postalCode}
                                            </Heading>
                                            <Heading as="h2" pt={1} fontSize="sm">
                                                {order?.billingAddress?.phone}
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
                                <OrderSummary
                                    basket={order}
                                    isGuestOrderLookup={true}
                                    fontSize="sm"
                                />
                            </Box>
                        ) : (
                            <Skeleton h="full" />
                        )}
                    </Grid>
                </Box>

                <Stack spacing={4} color="gray.900">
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
                                productItems={order?.productItems}
                                giftCertificateItems={order?.giftCertificateItems}
                                currency={activeCurrency || order.currency}
                            />
                        )}
                    </Stack>
                </Stack>
            </Stack>
        </Box>
    )
}

GuestOrderDetail.getTemplateName = () => 'account-order-history'

export default GuestOrderDetail
