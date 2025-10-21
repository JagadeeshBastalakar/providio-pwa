/*
 * Copyright (c) 2023, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React from 'react'
import PropTypes from 'prop-types'
import {Box, Image, Link} from '@salesforce/retail-react-app/app/components/shared/ui'

/**
 * Simple ImageTileWithLInk component that can be used inside any Layout component.
 * @param image Object containing the image url, _type and focalPoint.
 * @returns {JSX.Element}
 */
export const ImageWithLink = ({image, tabletImage, mobileImage, ITCLink, isLazy = true}) => {
    const defaultImageUrl = image?.url
    const tabletImageUrl = tabletImage?.url || defaultImageUrl
    const mobileImageUrl = mobileImage?.url || tabletImageUrl
    return (
        <Box>
            <Link href={ITCLink}>
                <figure>
                    <picture>
                        <source srcSet={`${mobileImageUrl}`} media="(max-width: 47.99em)" />
                        <source
                            srcSet={`${tabletImageUrl}`}
                            media="(min-width: 48em) and (max-width: 63.99em)"
                        />
                        <Image
                            src={defaultImageUrl}
                            ignoreFallback={true}
                            alt={image.alt}
                            title={image.alt}
                            w={'100%'}
                            loading={isLazy ? 'lazy' : 'eager'}
                            fetchpriority={isLazy ? undefined : 'high'}
                        />
                    </picture>
                </figure>
            </Link>
        </Box>
    )
}

ImageWithLink.propTypes = {
    image: PropTypes.shape({
        _type: PropTypes.string,
        focalPoint: PropTypes.shape({
            _type: PropTypes.string,
            x: PropTypes.number,
            y: PropTypes.number
        }),
        url: PropTypes.string,
        alt: PropTypes.string,
        src: PropTypes.string || PropTypes.object
    }),
    tabletImage: PropTypes.object,
    mobileImage: PropTypes.object,
    ITCLink: PropTypes.string,
    isLazy: PropTypes.bool
}

export default ImageWithLink
