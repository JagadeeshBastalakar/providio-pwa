/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import React, {forwardRef, useState, useImperativeHandle} from 'react'
import {useIntl} from 'react-intl'
import PropTypes from 'prop-types'
import {useHistory} from 'react-router-dom'

import {
    Flex,
    Skeleton,
    Box,
    VStack,
    Alert,
    AlertIcon,
    useStyleConfig
} from '@salesforce/retail-react-app/app/components/shared/ui'
import {useShopperBasketsMutation} from '@salesforce/commerce-sdk-react'
import {useDerivedProduct} from '../../hooks/use-derived-product'

// Hooks
import {useCurrentBasket} from '../../hooks/use-current-basket'
import useEinstein from '@salesforce/retail-react-app/app/hooks/use-einstein'
import {useToast} from '@salesforce/retail-react-app/app/hooks/use-toast'
import LoadingSpinner from '@salesforce/retail-react-app/app/components/loading-spinner'

// project components
import ProductTileSwatchGroup from '../swatch-group/product-tile'
import ProductTileSwatch from '../swatch-group/product-tile/swatch'

// constant
import {API_ERROR_MESSAGE} from '@salesforce/retail-react-app/app/constants'

const ProductSwatches = forwardRef(
    (
        {
            product,
            updateCart,
            isProductLoading,
            isProductPartOfSet = true,
            validateOrderability = (variant) => !isProductLoading && variant?.orderable
        },
        ref
    ) => {
        const {showLoading, variant, variationAttributes} = useDerivedProduct(
            product,
            isProductPartOfSet
        )
        const intl = useIntl()
        const history = useHistory()
        const einstein = useEinstein()
        const {formatMessage} = useIntl()
        const tileStyles = useStyleConfig('ProductTileSwatch')
        const {data: basket} = useCurrentBasket()
        const addItemToBasketMutation = useShopperBasketsMutation('addItemToBasket')

        const plpCartQuantity = 1 // as always to add 1 quantity from PLP
        const [showAddedToCartMessage, setShowAddedToCartMessage] = useState(false)
        const [hasATS, atsAvailablity] = useState(false)
        const [showSpinner, setShowSpinner] = useState(false)

        const showToast = useToast()
        const showError = () => {
            showToast({
                title: formatMessage(API_ERROR_MESSAGE),
                status: 'error'
            })
        }

        const showAtcMessage = (value) => {
            atsAvailablity(value)
            setShowAddedToCartMessage(true) // Set the state to true when product is successfully added to cart
            setTimeout(() => {
                setShowAddedToCartMessage(false) // Reset the state after a delay (e.g., 3 seconds)
            }, 2000)
        }

        // Define the function that you want to expose to the parent component
        const validateAndShowError = () => {
            // Validate that all attributes are selected before proceeding.
            const hasValidSelection = validateOrderability(variant)
            return hasValidSelection
        }

        const handleAddToCart = async (productSelectionValues) => {
            try {
                const productItems = productSelectionValues.map(() => ({
                    productId: productSelectionValues[0].productId,
                    price: productSelectionValues[0].price,
                    quantity: 1
                }))
                await addItemToBasketMutation.mutateAsync({
                    parameters: {basketId: basket.basketId},
                    body: productItems
                })
                atsAvailablity(true)
                setShowSpinner(false)
                einstein.sendAddToCart(productItems)
                return productSelectionValues
            } catch (error) {
                showError(error)
            }
        }

        const handleProductAddToCart = async (product) => {
            const productSelectionValues = Object.values({product})
            await handleAddToCart(productSelectionValues)
            const isAtsAvailablity = true // In stock
            showAtcMessage(isAtsAvailablity)
        }
        const handleCartItem = async () => {
            setShowSpinner(true)
            const hasValidSelection = validateAndShowError()

            if (!hasValidSelection) {
                const isAtsAvailablity = false // OOS
                setShowSpinner(false)
                showAtcMessage(isAtsAvailablity)
                return null
            }
            if (updateCart) {
                await updateCart(variant, plpCartQuantity)
                return
            }
            try {
                handleProductAddToCart(variant, plpCartQuantity)
            } catch (e) {
                showError(e)
            }
        }

        const childFunction = () => {
            handleCartItem()
        }
        useImperativeHandle(ref, () => ({
            childFunction // Expose the function as childFunction in the ref
        }))

        return (
            <Flex direction={'column'} data-testid="product-options" ref={ref}>
                {/* Basic information etc. title, price, breadcrumb*/}
                <Box className="atc-message">
                    {hasATS
                        ? showAddedToCartMessage && (
                              <Alert status="success" {...tileStyles.atcMessage}>
                                  <AlertIcon />
                                  {formatMessage({
                                      id: 'global.sucess.add_to_cart',
                                      defaultMessage: 'Sucessfully Added to Cart'
                                  })}
                              </Alert>
                          )
                        : showAddedToCartMessage && (
                              <Alert status="error" {...tileStyles.atcMessage}>
                                  <AlertIcon />
                                  {formatMessage({
                                      id: 'global.error.add_to_cart',
                                      defaultMessage: 'This Item is Out of Stock'
                                  })}
                              </Alert>
                          )}
                </Box>
                <Box display={'block'}>
                    {/* Variations & Quantity Selector & CTA buttons */}
                    <VStack
                        align="stretch"
                        className={'swatches-wrapper'}
                        width={'100%'}
                        p={2}
                        gap={0}
                    >
                        {/*
                                Customize the skeletons shown for attributes to suit your needs. At the point
                                that we show the skeleton we do not know how many variations are selectable. So choose
                                a a skeleton that will meet most of your needs.
                        */}
                        {showLoading ? (
                            <>
                                {/* First Attribute Skeleton */}
                                <Skeleton height={6} width={32} />
                                <Skeleton height={20} width={64} />

                                {/* Second Attribute Skeleton */}
                                <Skeleton height={6} width={32} />
                                <Skeleton height={20} width={64} />
                            </>
                        ) : (
                            <>
                                {/* Attribute Swatches */}
                                {variationAttributes.map((variationAttribute) => {
                                    const {
                                        id,
                                        name,
                                        selectedValue,
                                        values = []
                                    } = variationAttribute
                                    return (
                                        <ProductTileSwatchGroup
                                            key={id}
                                            onChange={(_, href) => {
                                                if (!href) return
                                                history.replace(href)
                                            }}
                                            variant={id === 'color' ? 'circle' : 'square'}
                                            value={selectedValue?.value}
                                            displayName={selectedValue?.name || ''}
                                            label={intl.formatMessage(
                                                {
                                                    defaultMessage: '{variantType}',
                                                    id: 'product_view.label.variant_type'
                                                },
                                                {variantType: name}
                                            )}
                                        >
                                            {values.map(({href, name, image, value, orderable}) => (
                                                <ProductTileSwatch
                                                    key={value}
                                                    href={href}
                                                    disabled={!orderable}
                                                    value={value}
                                                    name={name}
                                                >
                                                    {image ? (
                                                        <Box
                                                            height="100%"
                                                            width="100%"
                                                            backgroundRepeat="no-repeat"
                                                            backgroundSize="cover"
                                                            backgroundColor={name.toLowerCase()}
                                                            backgroundImage={
                                                                image
                                                                    ? `url(${
                                                                          image.disBaseLink ||
                                                                          image.link
                                                                      })`
                                                                    : ''
                                                            }
                                                        />
                                                    ) : (
                                                        name
                                                    )}
                                                </ProductTileSwatch>
                                            ))}
                                        </ProductTileSwatchGroup>
                                    )
                                })}
                            </>
                        )}
                    </VStack>
                </Box>
                {showSpinner && (
                    <Box>
                        <LoadingSpinner wrapperStyles={{...tileStyles.spinnerBlurBackground}} />
                    </Box>
                )}
            </Flex>
        )
    }
)

ProductSwatches.displayName = 'ProductSwatches'

ProductSwatches.propTypes = {
    product: PropTypes.object,
    isProductPartOfSet: PropTypes.bool,
    isProductLoading: PropTypes.bool,
    updateCart: PropTypes.func,
    validateOrderability: PropTypes.func
}

export default ProductSwatches
