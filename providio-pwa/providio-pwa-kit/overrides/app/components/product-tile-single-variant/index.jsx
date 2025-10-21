/*
 * This is a ProductTile component of another type in display
 * Diaplys onlt color variants - nav to PDP
 * Does not have ATC
 */

import React, {useRef, useState} from 'react'
import PropTypes from 'prop-types'
import {
    AspectRatio,
    Skeleton as ChakraSkeleton,
    Stack,
    Box,
    Text,
    Flex,
    Button,
    IconButton,
    useMultiStyleConfig,
    useDisclosure,
    useBreakpointValue
} from '@salesforce/retail-react-app/app/components/shared/ui'
import Link from '@salesforce/retail-react-app/app/components/link'
import {HeartIcon, HeartSolidIcon} from '../icons'

// Hooks
import {useIntl} from 'react-intl'
import {useCurrentBasket} from '../../hooks/use-current-basket'
import useEinstein from '@salesforce/retail-react-app/app/hooks/use-einstein'

// others

import {productUrlBuilder} from '@salesforce/retail-react-app/app/utils/url'
import DisplayPrice from '../display-price'
import {useProduct} from '@salesforce/commerce-sdk-react'
import {getDisplayPrice} from '../../utils/product-utils'
import {HiOutlineViewfinderCircle} from 'react-icons/hi2'
import {useShopperBasketsMutation} from '@salesforce/commerce-sdk-react'
import QuickViewModal from '../quick-view-modal'
import ImageGallery from '../image-gallery'
import ProductColorSwatches from '../product-color-swatches'
import ProductBadges from '../product-tile/badges'

// google-services
import {addToCart} from '../../google-services/pdp/add-to-cart'
import {useGoogleServices} from '../../google-services/hooks/use-google-services'
// preferences
import {useSiteCustomPreferences} from '../../hooks/use-site-custom-preferences'

export const Skeleton = () => {
    const styles = useMultiStyleConfig('ProductColorTile')

    return (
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
    )
}

const ProductTileSingleVariant = (props) => {
    const {product, enableFavourite = false, isFavourite, onFavouriteToggle} = props
    const {currency, productId} = product
    const localizedProductName = product.name ?? product.productName
    const {data: productDetail} = useProduct(
        {
            parameters: {
                id: productId,
                perPricebook: true,
                allImages: true
            }
        },
        {keepPreviousData: true}
    )
    const {basePrice, discountPrice} = getDisplayPrice(productDetail)
    const isProductASet = productDetail?.type.set
    const isPromoCalloutMsg = productDetail?.productPromotions?.[0]?.calloutMsg

    const {isOpen, onOpen, onClose} = useDisclosure()
    const isDevice = useBreakpointValue({base: true, lg: false})
    const styles = useMultiStyleConfig('ProductColorTile')
    const powerReviewOverride = useMultiStyleConfig('PowerReviewOverride')
    const {getcustomPreferencevalue} = useSiteCustomPreferences()
    const quickViewEnable = getcustomPreferencevalue('pwaQuickViewEnable')
    const {addEvent, addLayer, gaMeasurementID, gtmID} = useGoogleServices()
    const skeletonProps = {
        display: 'flex',
        justifyContent: 'left',
        my: '5px'
    }
    const inlinePowerReviewOverride = {
        '.p-w-r .pr-category-snippet': {
            margin: 0
        }
    }

    const {data: basket} = useCurrentBasket()
    const addItemToBasketMutation = useShopperBasketsMutation('addItemToBasket')
    /**************** Add To Cart ****************/
    const {formatMessage} = useIntl()
    const intl = useIntl()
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
        // google services
        await addToCart(
            productSelectionValues[0],
            productItems[0],
            gaMeasurementID,
            gtmID,
            addEvent,
            addLayer
        )

        einstein.sendAddToCart(productItems)
        return productSelectionValues
    }
    /**************** END of Add to Cart ****************/

    const handleQVButtonClick = (event) => {
        event.preventDefault()
        onOpen()
    }
    const ProductVariants = useRef(null)
    const isFavouriteLoading = useRef(false)
    const [isHovered, setIsHovered] = useState(false)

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
                    to={productUrlBuilder({id: productId}, intl.local)}
                >
                    {/* Badges on PLP */}
                    {productDetail && <ProductBadges product={productDetail} />}

                    <Box>
                        {productDetail && (
                            <ImageGallery
                                imageGroups={productDetail.imageGroups}
                                isSingleVariantTile={true}
                                lazy={false}
                            />
                        )}
                    </Box>
                    {isHovered && !isDevice && (
                        <>
                            <Box className="hover-content" {...styles.tileSwatchWrapper}>
                                <Flex width="100%" p={2}>
                                    <Box flex="3" {...styles.twoColumnBox} minH={'40px'}>
                                        <ProductColorSwatches
                                            product={productDetail}
                                            isProductLoading={false}
                                            ref={ProductVariants}
                                        />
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
                                                    {formatMessage({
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
            <Box className="tile-details" p={{base: 0, lg: 2}}>
                <Flex width="100%" direction={['column', 'column', 'row']}>
                    <Box
                        flex={['0 0 100%', '0 0 80%', '0 0 80%', '0 0 90%']}
                        width={['100%', '100%', '90%']}
                        {...styles.twoColumnBox}
                    >
                        <Link to={productUrlBuilder({id: productId}, intl.local)}>
                            <Text>{localizedProductName}</Text>
                        </Link>
                    </Box>
                    <Box
                        flex={['0 0 100%', '0 0 100%', '0 0 100%', '0 0 10%']}
                        width={['100%', '100%', '10%']}
                        {...styles.twoColumnBox}
                    >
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
                                                      defaultMessage:
                                                          'Remove {product} from wishlist'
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
                                    icon={
                                        isFavourite ? (
                                            <HeartSolidIcon className="svg-filter-color" />
                                        ) : (
                                            <HeartIcon />
                                        )
                                    }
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
                    </Box>
                </Flex>

                {isDevice && (
                    <ProductColorSwatches
                        product={productDetail}
                        isProductLoading={false}
                        ref={ProductVariants}
                    />
                )}
                <DisplayPrice
                    basePrice={basePrice}
                    discountPrice={discountPrice}
                    currency={currency}
                    isProductASet={isProductASet}
                    skeletonProps={skeletonProps}
                />
                {/* Promotion CallOut Message */}
                <Box my={1}>
                    {isPromoCalloutMsg && <Text color="promoTextcolor">{isPromoCalloutMsg}</Text>}
                </Box>
                {/* power reviews*/}
                <Box
                    className="pr-custom-ratings-plp"
                    mb={3}
                    sx={{...powerReviewOverride, ...inlinePowerReviewOverride}}
                >
                    <div
                        id={'category-snippet-' + product.productId}
                        className="category-snippet"
                    ></div>
                </Box>
            </Box>
        </Box>
    )
}

ProductTileSingleVariant.propTypes = {
    product: PropTypes.shape({
        name: PropTypes.string,
        currency: PropTypes.string,
        image: PropTypes.shape({
            alt: PropTypes.string,
            title: PropTypes.string,
            disBaseLink: PropTypes.string,
            link: PropTypes.string
        }),
        price: PropTypes.number,
        productName: PropTypes.string,
        productType: PropTypes.object,
        productId: PropTypes.string
    }),
    enableFavourite: PropTypes.bool,
    isFavourite: PropTypes.bool,
    onFavouriteToggle: PropTypes.func
}

export default ProductTileSingleVariant
