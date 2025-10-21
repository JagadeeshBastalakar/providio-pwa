/*
 * Copyright (c) 2022, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import React, {useRef, useState} from 'react'
import PropTypes from 'prop-types'
import {HeartIcon, HeartSolidIcon} from '../icons'
import {HiOutlineViewfinderCircle, HiOutlineShoppingCart} from 'react-icons/hi2'
import QuickViewModal from '../quick-view-modal'

// Components
import {
    AspectRatio,
    Box,
    Skeleton as ChakraSkeleton,
    Stack,
    useMultiStyleConfig,
    IconButton,
    Button,
    Text,
    useDisclosure
} from '@salesforce/retail-react-app/app/components/shared/ui'
import DynamicImage from '@salesforce/retail-react-app/app/components/dynamic-image'

// Hooks
import {useIntl} from 'react-intl'
import {useCurrentBasket} from '../../hooks/use-current-basket'
import useEinstein from '@salesforce/retail-react-app/app/hooks/use-einstein'

// Other
import {productUrlBuilder} from '@salesforce/retail-react-app/app/utils/url'
import Link from '@salesforce/retail-react-app/app/components/link'
import {getDisplayPrice} from '../../utils/product-utils'
import DisplayPrice from '../display-price'
import {useProduct} from '@salesforce/commerce-sdk-react'
import {useShopperBasketsMutation} from '@salesforce/commerce-sdk-react'
import ProductSwatches from '../product-swatches'
import ProductBadges from './badges'

// google-services
import {addToCart} from '../../google-services/pdp/add-to-cart'
import {useGoogleServices} from '../../google-services/hooks/use-google-services'
// preferences
import {useSiteCustomPreferences} from '../../hooks/use-site-custom-preferences'

// Component Skeleton
export const Skeleton = () => {
    const styles = useMultiStyleConfig('ProductTile')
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

/**
 * The ProductTile is a simple visual representation of a
 * product object. It will show it's default image, name and price.
 * It also supports favourite products, controlled by a heart icon.
 */
const ProductTile = (props) => {
    const intl = useIntl()
    const {
        product,
        enableFavourite = false,
        isFavourite,
        onFavouriteToggle,
        dynamicImageProps,
        ...rest
    } = props
    const {isOpen, onOpen, onClose} = useDisclosure()

    const {currency, image, productId} = product

    const {data: productDetail} = useProduct(
        {
            parameters: {
                id: productId,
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

    const {data: representedProductDetail} = useProduct(
        {
            parameters: {
                id: product.representedProduct.id,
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
    const {basePrice, discountPrice} = getDisplayPrice(productDetail)
    const isProductASet = productDetail?.type.set
    const isPromoCalloutMsg = productDetail?.productPromotions?.[0]?.calloutMsg

    // ProductTile is used by two components, RecommendedProducts and ProductList.
    // RecommendedProducts provides a localized product name as `name` and non-localized product
    // name as `productName`. ProductList provides a localized name as `productName` and does not
    // use the `name` property.
    const localizedProductName = product.name ?? product.productName

    const isFavouriteLoading = useRef(false)
    const styles = useMultiStyleConfig('ProductTile')
    const powerReviewOverride = useMultiStyleConfig('PowerReviewOverride')
    const {getcustomPreferencevalue} = useSiteCustomPreferences()
    const quickViewEnable = getcustomPreferencevalue('pwaQuickViewEnable')

    /****************************** Basket *********************************/
    const {data: basket} = useCurrentBasket()
    const addItemToBasketMutation = useShopperBasketsMutation('addItemToBasket')

    /**************** Add To Cart ****************/
    const {formatMessage} = useIntl()
    const einstein = useEinstein()
    const {addEvent, addLayer, gaMeasurementID, gtmID} = useGoogleServices()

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

    // Calls ATC function defined in ProductSwatches component
    const [isShowVariations, setShowVariations] = useState(false)
    const ProductVariants = useRef(null)
    const handleClickInChild = async () => {
        setShowVariations(true)
        if (ProductVariants.current) {
            ProductVariants.current.childFunction() // Call the function in the specific child component
        }
    }

    const showVariationsClick = () => {
        setShowVariations((prevState) => !prevState)
    }

    const handleTileMouseLeave = () => {
        setShowVariations(false)
    }

    const handleQVButtonClick = (event) => {
        event.preventDefault()
        onOpen()
    }
    const isStandardProduct =
        !product.productType.bundle &&
        !product.productType.set &&
        !product.productType.item &&
        !product.productType.option

    const skeletonProps = {
        display: 'flex',
        justifyContent: 'center'
    }

    return (
        <Box
            {...styles.container}
            {...styles.link}
            textAlign={'center'}
            onMouseLeave={handleTileMouseLeave}
        >
            <Link
                data-testid="product-tile"
                to={productUrlBuilder({id: productId}, intl.local)}
                _hover={{textDecoration: 'none'}}
                {...rest}
            >
                <Box position={'relative'}>
                    <Box {...styles.imageWrapper}>
                        {image && (
                            <AspectRatio {...styles.image}>
                                <DynamicImage
                                    src={`${image.disBaseLink || image.link}[?sw={width}&q=60]`}
                                    widths={dynamicImageProps?.widths}
                                    imageProps={{
                                        alt: image.alt,
                                        ...dynamicImageProps?.imageProps
                                    }}
                                />
                            </AspectRatio>
                        )}

                        {/* Badges on PLP */}
                        {productDetail && <ProductBadges product={productDetail} />}
                    </Box>
                    {quickViewEnable && (
                        <Button
                            variant={'solid'}
                            fontSize="xs"
                            onClick={handleQVButtonClick}
                            display={{base: 'none', md: 'none', lg: 'flex'}}
                            {...styles.qvButton}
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
                {/* Title */}
                <Text
                    {...styles.title}
                    style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        maxLines: 2
                    }}
                    pl={1}
                    pr={1}
                >
                    {localizedProductName}
                </Text>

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
            </Link>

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
            {/* PLP ATC section */}

            <Box display={{base: 'none', md: 'none', lg: 'block'}}>
                {isStandardProduct && (
                    <Box onClick={showVariationsClick} {...styles.swatchToggleLink}>
                        {isShowVariations
                            ? intl.formatMessage({
                                  id: 'product_tile.link.hide_variants',
                                  defaultMessage: '- Hide Variants'
                              })
                            : intl.formatMessage({
                                  id: 'product_tile.link.select_variants',
                                  defaultMessage: '+ Select Variants'
                              })}
                    </Box>
                )}
                {isShowVariations && (
                    <Box className="variant-selector" {...styles.tileSwatchWrapper}>
                        <ProductSwatches
                            product={representedProductDetail}
                            isProductLoading={false}
                            ref={ProductVariants}
                        />
                    </Box>
                )}
            </Box>

            <Stack
                direction={{base: 'column', lg: 'column', xl: 'row'}}
                justifyContent="center"
                mb={2}
                mt={3}
            >
                {isStandardProduct && (
                    <>
                        <Button
                            {...styles.atc}
                            variant={'outline'}
                            onClick={() => handleClickInChild()}
                            {...styles.atcButton}
                        >
                            <HiOutlineShoppingCart size={'1.2rem'} />
                            <Box ml={1}>
                                {formatMessage({
                                    defaultMessage: 'Add to Cart',
                                    id: 'product_view.button.add_to_cart'
                                })}
                            </Box>
                        </Button>
                    </>
                )}
            </Stack>

            {/* power reviews*/}
            <Box className="pr-custom-ratings-plp" mb={3} sx={powerReviewOverride}>
                <div
                    id={'category-snippet-' + product.productId}
                    className="category-snippet"
                ></div>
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
        price: PropTypes.number,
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
        productType: PropTypes.object,
        representedProduct: PropTypes.shape({
            id: PropTypes.string
        }),
        productId: PropTypes.string,
        hitType: PropTypes.string,
        orderable: PropTypes.bool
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
    dynamicImageProps: PropTypes.object
}

export default ProductTile
