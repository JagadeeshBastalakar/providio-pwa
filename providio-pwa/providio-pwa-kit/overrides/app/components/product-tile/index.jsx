/*
 * Copyright (c) 2022, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import React, {useMemo, useRef, useState} from 'react'
import PropTypes from 'prop-types'
import DisplayPrice from '../../components/display-price'

// Components
import {
    AspectRatio,
    Badge,
    Box,
    Skeleton as ChakraSkeleton,
    Text,
    Stack,
    useMultiStyleConfig,
    IconButton,
    HStack,
    Button,
    Flex,
    useDisclosure,
    useBreakpointValue
} from '@salesforce/retail-react-app/app/components/shared/ui'
// import ImageGallery from '../image-gallery'
import DynamicImage from '@salesforce/retail-react-app/app/components/dynamic-image'

import QuickViewModal from '../quick-view-modal'

// Project Components
import {HeartIcon, HeartSolidIcon} from '../icons'
import Link from '@salesforce/retail-react-app/app/components/link'
import Swatch from '@salesforce/retail-react-app/app/components/swatch-group/swatch'
import SwatchGroup from '@salesforce/retail-react-app/app/components/swatch-group'
import PromoCallout from './promo-callout'
import {useShopperBasketsMutationHelper} from '@salesforce/commerce-sdk-react'

// Hooks
import {useIntl} from 'react-intl'
import useEinstein from '@salesforce/retail-react-app/app/hooks/use-einstein'

// Other
import {
    PRODUCT_TILE_SELECTABLE_ATTRIBUTE_ID,
    PRODUCT_TILE_IMAGE_VIEW_TYPE,
    PRODUCT_BADGE_DETAILS
} from '@salesforce/retail-react-app/app/constants'
import {productUrlBuilder, rebuildPathWithParams} from '@salesforce/retail-react-app/app/utils/url'
import {getPriceData} from '@salesforce/retail-react-app/app/utils/product-utils'
import {useCurrency} from '@salesforce/retail-react-app/app/hooks'
import {getDecoratedVariationAttributes} from '@salesforce/retail-react-app/app/utils/product-utils'
import {HiOutlineViewfinderCircle} from 'react-icons/hi2'

// google services
import {useGoogleServices} from '../../google-services/hooks/use-google-services'
import {addToCart} from '../../google-services/pdp/add-to-cart'

import {filterImageGroups} from '@salesforce/retail-react-app/app/utils/product-utils'
// preferences
import {useSiteCustomPreferences} from '../../hooks/use-site-custom-preferences'

const PricingAndPromotionsSkeleton = () => {
    return (
        <Stack spacing={2} data-testid="sf-product-tile-pricing-and-promotions-skeleton">
            <ChakraSkeleton width="80px" height="20px" />
            <ChakraSkeleton width={{base: '120px', md: '220px'}} height="12px" />
        </Stack>
    )
}

// Component Skeleton
export const Skeleton = () => {
    const styles = useMultiStyleConfig('ProductTile')
    return (
        <Box>
            <Box data-testid="sf-product-tile-skeleton">
                <Stack spacing={2}>
                    <Box {...styles.imageWrapper}>
                        <AspectRatio ratio={1} {...styles.image}>
                            <ChakraSkeleton />
                        </AspectRatio>
                    </Box>
                    <ChakraSkeleton width="80px" height="20px" />
                    <ChakraSkeleton width={{base: '120px', md: '220px'}} height="12px" />
                </Stack>
            </Box>
            <PricingAndPromotionsSkeleton />
        </Box>
    )
}

/**
 * The ProductTile is a simple visual representation of a
 * product object. It will show it's default image, name and price.
 * It also supports favourite products, controlled by a heart icon.
 */
const ProductTile = (props) => {
    const {
        index = 0,
        dynamicImageProps,
        enableFavourite = false,
        isFavourite,
        onFavouriteToggle,
        product,
        selectableAttributeId = PRODUCT_TILE_SELECTABLE_ATTRIBUTE_ID,
        badgeDetails = PRODUCT_BADGE_DETAILS,
        imageViewType = PRODUCT_TILE_IMAGE_VIEW_TYPE,
        isRefreshingData = false,
        ...rest
    } = props
    const {imageGroups, productId, representedProduct, variants} = product

    const productDetail = product

    // const {data: productDetail} = useProduct(
    //     {
    //         parameters: {
    //             id: productId,
    //             perPricebook: true,
    //             allImages: true
    //         }
    //     },
    //     {
    //         // When shoppers select a different variant (and the app fetches the new data),
    //         // the old data is still rendered (and not the skeletons).
    //         keepPreviousData: true
    //     }
    // )

    const intl = useIntl()
    const {currency} = useCurrency()
    const isFavouriteLoading = useRef(false)
    const styles = useMultiStyleConfig('ProductTile')
    const powerReviewOverride = useMultiStyleConfig('PowerReviewOverride')
    const {getcustomPreferencevalue} = useSiteCustomPreferences()
    const quickViewEnable = getcustomPreferencevalue('pwaQuickViewEnable')

    const isMasterVariant = !!variants
    const initialVariationValue =
        isMasterVariant && !!representedProduct
            ? variants?.find((variant) => variant.productId == product.representedProduct.id)
                  ?.variationValues?.[selectableAttributeId]
            : undefined

    const [selectableAttributeValue, setSelectableAttributeValue] = useState(initialVariationValue)

    // Primary URL user to wrap the ProduceTile.
    const productUrl = useMemo(
        () =>
            rebuildPathWithParams(productUrlBuilder({id: productId}), {
                [selectableAttributeId]: selectableAttributeValue
            }),
        [product, selectableAttributeId, selectableAttributeValue]
    )

    // NOTE: variationAttributes are only defined for master/variant type products.
    const variationAttributes = useMemo(() => getDecoratedVariationAttributes(product), [product])

    // ProductTile is used by two components, RecommendedProducts and ProductList.
    // RecommendedProducts provides a localized product name as `name` and non-localized product
    // name as `productName`. ProductList provides a localized name as `productName` and does not
    // use the `name` property.
    const localizedProductName = product.name ?? product.productName

    const productWithFilteredVariants = useMemo(() => {
        const variants = product?.variants?.filter(
            ({variationValues}) =>
                variationValues[selectableAttributeId] === selectableAttributeValue
        )
        return {
            ...product,
            variants
        }
    }, [product, selectableAttributeId, selectableAttributeValue])

    // Pricing is dynamic! Ensure we are showing the right price for the selected variation attribute
    // value.
    const priceData = useMemo(() => {
        return getPriceData(productWithFilteredVariants)
    }, [productWithFilteredVariants])

    // Retrieve product badges
    const filteredLabels = useMemo(() => {
        const labelsMap = new Map()
        if (product?.representedProduct) {
            badgeDetails.forEach((item) => {
                if (
                    item.propertyName &&
                    typeof product.representedProduct[item.propertyName] === 'boolean' &&
                    product.representedProduct[item.propertyName] === true
                ) {
                    labelsMap.set(intl.formatMessage(item.label), item.color)
                }
            })
        }
        return labelsMap
    }, [product, badgeDetails])

    const {isOpen, onOpen, onClose} = useDisclosure()
    const handleQVButtonClick = (event) => {
        event.preventDefault()
        onOpen()
    }
    const [isHovered, setIsHovered] = useState(false)
    const [isFocused, setIsFocused] = useState(false)
    const isDevice = useBreakpointValue({base: true, sm: 'true', lg: false})
    const {addItemToNewOrExistingBasket} = useShopperBasketsMutationHelper()
    const {addEvent, addLayer, gaMeasurementID, gtmID} = useGoogleServices()

    // Primary image for the tile, the image is determined from the product and selected variation attributes.
    const image = useMemo(() => {
        // NOTE: If the selectable variation attribute doesn't exist in the products variation attributes
        // array, lets not filter the image groups on it. This ensures we always return an image for non-variant
        // type products.
        const hasSelectableAttribute = product?.variationAttributes?.find(
            ({id}) => id === selectableAttributeId
        )

        const variationValues = {[selectableAttributeId]: selectableAttributeValue}
        const filteredImageGroups = filterImageGroups(imageGroups, {
            viewType: imageViewType,
            variationValues: hasSelectableAttribute ? variationValues : {}
        })

        // Return the first image of the first group.
        return filteredImageGroups?.[0]?.images[0]
    }, [product, selectableAttributeId, selectableAttributeValue, imageViewType])

    const einstein = useEinstein()
    const handleAddToCartQv = async (productSelectionValues) => {
        const productItems = productSelectionValues.map(({variant, quantity}) => ({
            productId: variant.productId,
            price: variant.price,
            quantity
        }))

        await addItemToNewOrExistingBasket(productItems)

        einstein.sendAddToCart(productItems)

        // google services
        await addToCart(
            productSelectionValues[0],
            productItems[0],
            gaMeasurementID,
            gtmID,
            addEvent,
            addLayer
        )

        // If the items were successfully added, set the return value to be used
        // by the add to cart modal.
        return productSelectionValues
    }

    return (
        <Box
            {...styles.container}
            overflow="hidden"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <Link
                data-testid="product-tile"
                to={productUrl}
                {...styles.link}
                {...rest}
                onFocus={() => setIsFocused(true)}
                onBlur={(e) => {
                    // Only blur if focus is leaving the container and its children
                    if (!e.currentTarget.contains(e.relatedTarget)) {
                        setIsFocused(false)
                    }
                }}
            >
                <Box {...styles.imageWrapper}>
                    <AspectRatio {...styles.image} width="100%" ratio={1}>
                        <DynamicImage
                            data-testid="product-tile-image"
                            src={`${
                                image?.disBaseLink ||
                                image?.link ||
                                product?.image?.disBaseLink ||
                                product?.image?.link
                            }[?sw={width}&q=60]`}
                            widths={dynamicImageProps?.widths}
                            imageProps={{
                                // treat img as a decorative item, we don't need to pass `image.alt`
                                // since it is the same as product name
                                // which can cause confusion for individuals who uses screen readers
                                alt: '',
                                loading: index < 6 ? 'eager' : 'lazy',
                                ...dynamicImageProps?.imageProps
                            }}
                        />
                    </AspectRatio>
                </Box>

                {/* Swatches */}
                {(isHovered || isFocused) && !isDevice && (
                    <>
                        <Box className="hover-content" {...styles.tileSwatchWrapper}>
                            <Flex width="100%" p={2}>
                                <Box>
                                    {variationAttributes
                                        ?.filter(({id}) => selectableAttributeId === id)
                                        ?.map(({id, name, values}) => (
                                            <SwatchGroup
                                                ariaLabel={name}
                                                key={id}
                                                value={selectableAttributeValue}
                                                handleChange={(value) => {
                                                    setSelectableAttributeValue(value)
                                                }}
                                            >
                                                {values?.map(({name, swatch, value}) => {
                                                    const content = swatch ? (
                                                        <Box
                                                            height="100%"
                                                            width="100%"
                                                            minWidth="32px"
                                                            backgroundRepeat="no-repeat"
                                                            backgroundSize="cover"
                                                            backgroundColor={name.toLowerCase()}
                                                            backgroundImage={`url(${
                                                                swatch?.disBaseLink || swatch.link
                                                            })`}
                                                        />
                                                    ) : (
                                                        name
                                                    )

                                                    return (
                                                        <Swatch
                                                            key={value}
                                                            value={value}
                                                            name={name}
                                                            variant={'circle'}
                                                            isFocusable={true}
                                                        >
                                                            {content}
                                                        </Swatch>
                                                    )
                                                })}
                                            </SwatchGroup>
                                        ))}
                                </Box>
                                <Box flex="2" {...styles.twoColumnBox} justifyContent={'end'}>
                                    {quickViewEnable && (
                                        <Button
                                            variant={'solid'}
                                            fontSize="xs"
                                            onClick={handleQVButtonClick}
                                            display={{base: 'none', md: 'none', lg: 'flex'}}
                                            {...styles.qvButtonAside}
                                        >
                                            <HiOutlineViewfinderCircle size={'1.2rem'} />
                                            <Box ml={1}>
                                                {intl.formatMessage({
                                                    defaultMessage: 'Quick View',
                                                    id: 'product_view.button.quick_view'
                                                })}
                                            </Box>
                                        </Button>
                                    )}
                                </Box>
                            </Flex>
                        </Box>
                    </>
                )}
            </Link>

            {/*Quick View Modal*/}
            {isOpen && (
                <QuickViewModal
                    isOpen={isOpen}
                    onOpen={onOpen}
                    onClose={onClose}
                    product={productDetail}
                    addToCart={(variant, quantity) =>
                        handleAddToCartQv([{product: productDetail, variant, quantity}])
                    }
                />
            )}

            {isDevice && (
                <Box marginLeft={'8px'}>
                    {variationAttributes
                        ?.filter(({id}) => selectableAttributeId === id)
                        ?.map(({id, name, values}) => (
                            <SwatchGroup
                                ariaLabel={name}
                                key={id}
                                value={selectableAttributeValue}
                                handleChange={(value) => {
                                    setSelectableAttributeValue(value)
                                }}
                            >
                                {values?.map(({name, swatch, value}) => {
                                    const content = swatch ? (
                                        <Box
                                            height="100%"
                                            width="100%"
                                            minWidth="32px"
                                            backgroundRepeat="no-repeat"
                                            backgroundSize="cover"
                                            backgroundColor={name.toLowerCase()}
                                            backgroundImage={`url(${
                                                swatch?.disBaseLink || swatch.link
                                            })`}
                                        />
                                    ) : (
                                        name
                                    )

                                    return (
                                        <Swatch
                                            key={value}
                                            value={value}
                                            name={name}
                                            variant={'circle'}
                                            isFocusable={true}
                                        >
                                            {content}
                                        </Swatch>
                                    )
                                })}
                            </SwatchGroup>
                        ))}
                </Box>
            )}

            {enableFavourite && (
                <Box
                    onClick={(e) => {
                        // stop click event from bubbling
                        // to avoid user from clicking the underlying
                        // product while the favourite icon is disabled
                        e.preventDefault()
                    }}
                >
                    <IconButton
                        data-testid="wishlist-button"
                        aria-label={
                            isFavourite
                                ? intl.formatMessage(
                                      {
                                          id: 'product_tile.assistive_msg.remove_from_wishlist',
                                          defaultMessage: 'Remove {product} from wishlist'
                                      },
                                      {product: localizedProductName}
                                  )
                                : intl.formatMessage(
                                      {
                                          id: 'product_tile.assistive_msg.add_to_wishlist',
                                          defaultMessage: 'Add {product} to wishlist'
                                      },
                                      {product: localizedProductName}
                                  )
                        }
                        icon={isFavourite ? <HeartSolidIcon /> : <HeartIcon />}
                        {...styles.favIcon}
                        onClick={async () => {
                            if (!isFavouriteLoading.current) {
                                isFavouriteLoading.current = true
                                await onFavouriteToggle(!isFavourite)
                                isFavouriteLoading.current = false
                            }
                        }}
                    />
                </Box>
            )}

            {filteredLabels.size > 0 && (
                <HStack {...styles.badgeGroup}>
                    {Array.from(filteredLabels.entries()).map(([label, colorScheme]) => (
                        <Badge key={label} data-testid="product-badge" colorScheme={colorScheme}>
                            {label}
                        </Badge>
                    ))}
                </HStack>
            )}
            {/* Title */}
            <Link data-testid="product-tile-name" to={productUrl} {...styles.link} {...rest}>
                <Text {...styles.title}>{localizedProductName}</Text>
            </Link>

            {isRefreshingData ? (
                <PricingAndPromotionsSkeleton />
            ) : (
                <>
                    {/* Price */}
                    <DisplayPrice priceData={priceData} currency={currency} />

                    {/* Promotion call-out message */}
                    {shouldShowPromoCallout(productWithFilteredVariants) && (
                        <PromoCallout product={productWithFilteredVariants} />
                    )}
                </>
            )}

            {/* power reviews*/}
            <Box className="pr-custom-ratings-plp" mb={3} sx={powerReviewOverride}>
                <Box
                    id={'category-snippet-' + product.productId}
                    className="category-snippet"
                ></Box>
            </Box>
        </Box>
    )
}

ProductTile.displayName = 'ProductTile'

ProductTile.propTypes = {
    /**
     * The product search hit that will be represented in this
     * component.
     */
    product: PropTypes.shape({
        currency: PropTypes.string,
        image: PropTypes.shape({
            alt: PropTypes.string,
            disBaseLink: PropTypes.string,
            link: PropTypes.string
        }),
        imageGroups: PropTypes.array,
        price: PropTypes.number,
        priceRanges: PropTypes.array,
        tieredPrices: PropTypes.array,
        // `name` is present and localized when `product` is provided by a RecommendedProducts component
        // (from Shopper Products `getProducts` endpoint), but is not present when `product` is
        // provided by a ProductList component.
        // See: https://developer.salesforce.com/docs/commerce/commerce-api/references/shopper-products?meta=getProducts
        name: PropTypes.string,
        // `productName` is localized when provided by a ProductList component (from Shopper Search
        // `productSearch` endpoint), but is NOT localized when provided by a RecommendedProducts
        // component (from Einstein Recommendations `getRecommendations` endpoint).
        // See: https://developer.salesforce.com/docs/commerce/commerce-api/references/shopper-search?meta=productSearch
        // See: https://developer.salesforce.com/docs/commerce/einstein-api/references/einstein-api-quick-start-guide?meta=getRecommendations
        // Note: useEinstein() transforms snake_case property names from the API response to camelCase
        productName: PropTypes.string,
        productId: PropTypes.string,
        productPromotions: PropTypes.array,
        representedProduct: PropTypes.object,
        hitType: PropTypes.string,
        variationAttributes: PropTypes.array,
        variants: PropTypes.array,
        type: PropTypes.shape({
            set: PropTypes.bool,

            bundle: PropTypes.bool,
            item: PropTypes.bool
        })
    }),
    /**
     * Enable adding/removing product as a favourite.
     * Use case: wishlist.
     */
    enableFavourite: PropTypes.bool,
    /**
     * Display the product as a favourite.
     */
    isFavourite: PropTypes.bool,
    /**
     * Callback function to be invoked when the user
     * interacts with favourite icon/button.
     */
    onFavouriteToggle: PropTypes.func,
    /**
     * The `viewType` of the image component. This defaults to 'large'.
     */
    imageViewType: PropTypes.string,
    /**
     * When displaying a master/variant product, this value represents the variation attribute that is displayed
     * as a swatch below the main image. The default for this property is `color`.
     */
    selectableAttributeId: PropTypes.string,
    dynamicImageProps: PropTypes.object,
    /**
     * Details of badge labels and the corresponding product custom properties that enable badges.
     */
    badgeDetails: PropTypes.array,
    isRefreshingData: PropTypes.bool,
    /**
     * The index of the product tile in a list.
     * Used for optimizing image loading.
     */
    index: PropTypes.number
}

export default ProductTile

const shouldShowPromoCallout = (productWithFilteredVariants) => {
    return productWithFilteredVariants.variants
        ? Boolean(productWithFilteredVariants.variants.find((variant) => variant.productPromotions))
        : Boolean(productWithFilteredVariants.productPromotions)
}
