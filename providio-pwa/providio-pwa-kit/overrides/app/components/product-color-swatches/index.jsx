/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 *
 * Loops only color swatches with filter and holds isSingleVariant (Tile) for conditional display
 */

import React, {forwardRef} from 'react'
import PropTypes from 'prop-types'
import {Skeleton, Box} from '@salesforce/retail-react-app/app/components/shared/ui'
import Link from '@salesforce/retail-react-app/app/components/link'

// hooks
import {useDerivedProduct} from '../../hooks/use-derived-product'

// project components
import ProductTileSwatchGroup from '../swatch-group/product-tile'
import ProductTileSwatch from '../swatch-group/product-tile/swatch'

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const ProductColorSwatches = forwardRef(({product, isProductPartOfSet = true}, ref) => {
    const {showLoading, variationAttributes} = useDerivedProduct(product, isProductPartOfSet)

    return (
        <Box display={'block'} className={'color-group-wrapper'} width={'100%'}>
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
                    {variationAttributes
                        // filter to be changed based on product variant required ex: shape/size/type
                        .filter((variationAttribute) => variationAttribute.id === 'color')
                        .map((variationAttribute) => {
                            const {id, selectedValue, values = []} = variationAttribute
                            return (
                                <ProductTileSwatchGroup
                                    key={id}
                                    variant={id === 'color' ? 'circle' : 'square'}
                                    value={selectedValue?.value}
                                    displayName={selectedValue?.name || ''}
                                    isSingleVariantTile={true}
                                >
                                    {values.map(({name, image, value, orderable}) => (
                                        <ProductTileSwatch
                                            key={value}
                                            disabled={!orderable}
                                            value={value}
                                            name={name}
                                            isSingleVariantTile={true}
                                        >
                                            <Link
                                                to={`/product/${
                                                    product?.master?.masterId || product.id
                                                }?${product.variationAttributes[0].id}=${value}`}
                                                width="100%"
                                                height="100%"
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
                                            </Link>
                                        </ProductTileSwatch>
                                    ))}
                                </ProductTileSwatchGroup>
                            )
                        })}
                </>
            )}
        </Box>
    )
})

ProductColorSwatches.displayName = 'ProductColorSwatches'

ProductColorSwatches.propTypes = {
    product: PropTypes.object,
    isProductPartOfSet: PropTypes.bool
}

export default ProductColorSwatches
