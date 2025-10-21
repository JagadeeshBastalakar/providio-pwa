import React, {useRef, useState, useMemo} from 'react'
import {useIntl} from 'react-intl'
import PropTypes from 'prop-types'

// Chakra Components
import {
    Box,
    useMultiStyleConfig,
    Button,
    Text,
    Flex,
    useDisclosure,
    useBreakpointValue,
    IconButton,
    AspectRatio
} from '@salesforce/retail-react-app/app/components/shared/ui'

// Project Components
import Link from '@salesforce/retail-react-app/app/components/link'
import DynamicImage from '@salesforce/retail-react-app/app/components/dynamic-image'
import {HeartIcon} from '../../../components/icons'

// Utilities
import {useProduct} from '@salesforce/commerce-sdk-react'
import {useShopperBasketsMutation} from '@salesforce/commerce-sdk-react'
import {getPriceData} from '@salesforce/retail-react-app/app/utils/product-utils'
import {useCurrency} from '@salesforce/retail-react-app/app/hooks'
import {
    filterImageGroups,
    getDecoratedVariationAttributes
} from '@salesforce/retail-react-app/app/utils/product-utils'
import {productUrlBuilder, rebuildPathWithParams} from '@salesforce/retail-react-app/app/utils/url'

// Hooks
import {useCurrentBasket} from '../../../hooks/use-current-basket'
import useEinstein from '@salesforce/retail-react-app/app/hooks/use-einstein'

// Other Components
import DisplayPrice from '../../../components/display-price'
import Swatch from '@salesforce/retail-react-app/app/components/swatch-group/swatch'
import SwatchGroup from '@salesforce/retail-react-app/app/components/swatch-group'
import QuickViewModal from '../../../components/quick-view-modal'
import PromoCallout from '../../../components/product-tile/promo-callout'

// Other
import {
    PRODUCT_TILE_SELECTABLE_ATTRIBUTE_ID,
    PRODUCT_TILE_IMAGE_VIEW_TYPE
} from '@salesforce/retail-react-app/app/constants'

// React Icons
import {HiOutlineViewfinderCircle} from 'react-icons/hi2'
// preferences
import {useSiteCustomPreferences} from '../../../hooks/use-site-custom-preferences'

export const ProductTile = ({product}) => {
    /*********** Product based on url parameter **************/
    const {data: productDetail} = useProduct(
        {
            parameters: {
                id: product,
                perPricebook: true,
                allImages: true
            }
        },
        {
            // When shoppers select a different variant (and the app fetches the new data),
            // the old data is still rendered (and not the skeletons).
            keepPreviousData: true
        }
    )

    const intl = useIntl()

    const priceData = getPriceData(productDetail)

    const localizedProductName = productDetail ? productDetail.name : ''
    const styles = useMultiStyleConfig('ProductTile')
    const isMobile = useBreakpointValue({base: true, md: false})

    const powerReviewOverride = {
        '.p-w-r .pr-snippet .pr-snippet-stars-png .pr-star-v4': {
            width: isMobile ? '12px' : '17px',
            height: isMobile ? '12px' : '17px'
        },
        '.p-w-r .pr-snippet div': {
            fontSize: isMobile ? '12px' : '14px',
            fontFamily: `'Source Sans Pro', sans-serif`,
            lineHeight: '14px'
        },
        '.p-w-r .pr-snippet .pr-snippet-stars-png .pr-snippet-rating-decimal': {
            padding: '0 2px',
            border: 0
        },
        '.pr-no-reviews, .pr-category-snippet__total, .pr-snippet-rating-decimal': {
            display: 'none'
        },
        '.p-w-r .pr-snippet-stars, .p-w-r .pr-review-snapshot, .p-w-r .pr-read-review, .p-w-r .pr-review-display, .p-w-r pr-rd-no-reviews':
            {
                background: 'transparent'
            },
        '.p-w-r .pr-review-display': {background: 'transparent'},
        '.p-w-r a, .p-w-r .pr-read-review a, .p-w-r .pr-review-display a': {color: 'primaryColor'},
        '.p-w-r .pr-category-snippet': {display: 'block', marginLeft: '8px', marginTop: '5px'}
    }

    const [isHovered, setIsHovered] = useState(false)
    const isDevice = useBreakpointValue({base: true, lg: false})
    const {isOpen, onOpen, onClose} = useDisclosure()

    const {data: basket} = useCurrentBasket()
    const addItemToBasketMutation = useShopperBasketsMutation('addItemToBasket')
    const {getcustomPreferencevalue} = useSiteCustomPreferences()
    const quickViewEnable = getcustomPreferencevalue('pwaQuickViewEnable')

    /**************** Quick View Add To Cart ****************/
    const einstein = useEinstein()

    const handleAddToCartQv = async (productSelectionValues) => {
        const productItems = productSelectionValues.map(({variant, quantity}) => ({
            productId: variant.productId,
            price: variant.price,
            quantity
        }))

        await addItemToBasketMutation.mutateAsync({
            parameters: {basketId: basket.basketId},
            body: productItems
        })

        einstein.sendAddToCart(productItems)
        return productSelectionValues
    }

    const handleQVButtonClick = (event) => {
        event.preventDefault()
        onOpen()
    }

    const isFavouriteLoading = useRef(false)
    const selectableAttributeId = PRODUCT_TILE_SELECTABLE_ATTRIBUTE_ID
    const imageViewType = PRODUCT_TILE_IMAGE_VIEW_TYPE
    const imageGroups = productDetail?.imageGroups
    const dynamicImageProps = {
        widths: ['50vw', '50vw', '20vw', '20vw', '25vw']
    }
    const {currency} = useCurrency()
    const variants = productDetail?.variants
    const isMasterVariant = !!variants
    const initialVariationValue = isMasterVariant
        ? variants?.find((variant) => variant.productId)?.variationValues?.[selectableAttributeId]
        : undefined
    const [selectableAttributeValue, setSelectableAttributeValue] = useState(initialVariationValue)
    const productWithFilteredVariants = useMemo(() => {
        const variants = productDetail?.variants?.filter(
            ({variationValues}) =>
                variationValues[selectableAttributeId] === selectableAttributeValue
        )
        return {
            ...productDetail,
            variants
        }
    }, [productDetail, selectableAttributeId, selectableAttributeValue])

    // Primary URL user to wrap the ProduceTile.
    const productUrl = useMemo(
        () =>
            rebuildPathWithParams(productUrlBuilder({id: productDetail?.master?.masterId}), {
                [selectableAttributeId]: selectableAttributeValue
            }),
        [productDetail, selectableAttributeId, selectableAttributeValue]
    )

    // Primary image for the tile, the image is determined from the product and selected variation attributes.
    const image = useMemo(() => {
        // NOTE: If the selectable variation attribute doesn't exist in the products variation attributes
        // array, lets not filter the image groups on it. This ensures we always return an image for non-variant
        // type products.
        const hasSelectableAttribute = productDetail?.variationAttributes?.find(
            ({id}) => id === selectableAttributeId
        )

        const variationValues = {[selectableAttributeId]: selectableAttributeValue}
        const filteredImageGroups = filterImageGroups(imageGroups, {
            viewType: imageViewType,
            variationValues: hasSelectableAttribute ? variationValues : {}
        })

        // Return the first image of the first group.
        return filteredImageGroups?.[0]?.images[0]
    }, [productDetail, selectableAttributeId, selectableAttributeValue, imageViewType])

    // NOTE: variationAttributes are only defined for master/variant type products.
    const variationAttributes = useMemo(
        () => getDecoratedVariationAttributes(productDetail),
        [productDetail]
    )

    /**************** END of Quick View Add to Cart ****************/

    return (
        <Box
            {...styles.container}
            overflow="hidden"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <Box position={'relative'}>
                <Link
                    data-testid="product-tile"
                    to={productUrl}
                    {...styles.link}
                    aria-label={localizedProductName}
                >
                    <AspectRatio {...styles.image}>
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
                                loading: 'lazy',
                                ...dynamicImageProps?.imageProps
                            }}
                        />
                    </AspectRatio>

                    {/* Swatches */}
                    {isHovered && !isDevice && (
                        <>
                            <Box className="hover-content" {...styles.pdTileSwatchWrapper}>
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
                                                                    swatch?.disBaseLink ||
                                                                    swatch.link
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
            </Box>
            <Box className="tile-details" p={{base: 0, lg: 2}} {...styles.tileDetails}>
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
                {/* Title */}
                <Link data-testid="product-tile-name" to={productUrl} {...styles.link}>
                    <Text {...styles.title}>{localizedProductName}</Text>
                </Link>

                {/* Price */}
                <Box minHeight="50px">
                    <DisplayPrice ml={2} priceData={priceData} currency={currency} />
                </Box>

                {/* Promotion call-out message */}
                <PromoCallout {...styles.promo} product={productWithFilteredVariants} />

                {/* power reviews*/}
                <Box className="pr-custom-ratings-plp" mb={3} sx={powerReviewOverride}>
                    <Box id={'category-snippet-' + product} className="category-snippet"></Box>
                </Box>
            </Box>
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
                    aria-label="Add to Wishlist"
                    icon={<HeartIcon />}
                    {...styles.favIcon}
                    onClick={async () => {
                        if (!isFavouriteLoading.current) {
                            isFavouriteLoading.current = true
                            // await onFavouriteToggle(!isFavourite);
                            isFavouriteLoading.current = false
                        }
                    }}
                />
            </Box>
        </Box>
    )
}

ProductTile.propTypes = {
    product: PropTypes.string
}
