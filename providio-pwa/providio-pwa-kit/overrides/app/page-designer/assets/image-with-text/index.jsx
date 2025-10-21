/*
 * Copyright (c) 2023, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React from 'react'
import PropTypes from 'prop-types'
import {Box, Image, Text} from '@salesforce/retail-react-app/app/components/shared/ui'
import Link from '@salesforce/retail-react-app/app/components/link'
import {customCategoryUrlBuilder} from '../../../utils/custom-utils'

/**
 * Image with text component
 *
 * @param {object} props
 * @param {string} - props.ITCLink - Image Link.
 * @param {string} - props.ITCText - Text Below Image.
 * @param {image} - props.image - Image.
 * @param {string} - props.heading - Text Overlay.
 * @param {string} - props.alt - The image alt text shown by the component.
 * @returns {React.ReactElement} - ImageWithText component.
 */
export const ImageWithText = ({
    ITCLink,
    ITCText,
    image,
    heading,
    alt,
    text_headline,
    text_description
}) => {
    const hasCaption = ITCText || heading || text_headline

    const ImageComponent = () => (
        <Image
            className={'image-with-text-image'}
            data-testid={'image-with-text-image'}
            src={image?.src?.mobile ? image?.src?.mobile : image?.url}
            ignoreFallback={true}
            alt={alt}
            title={alt}
            filter={heading ? 'brightness(40%)' : undefined}
        />
    )
    return (
        <Box className={'image-with-text'}>
            <Box
                as="figure"
                className={'image-with-text-figure'}
                position={'relative'}
                margin={0}
                w="100%"
            >
                <picture>
                    <source srcSet={image?.src?.tablet} media="(min-width: 48em)" />
                    <source srcSet={image?.src?.desktop} media="(min-width: 64em)" />
                    {ITCLink ? (
                        <Link href={customCategoryUrlBuilder(ITCLink)}>
                            <ImageComponent />
                        </Link>
                    ) : (
                        <ImageComponent />
                    )}
                </picture>
                {hasCaption && (
                    <Text as="figcaption" textAlign="center">
                        {text_headline && (
                            <Box className={'image-with-text-heading-container'}>
                                <Text
                                    className={'image-with-text-text-underneath'}
                                    as="h3"
                                    fontSize="2xl"
                                    fontWeight="semibold"
                                    m="1rem 0"
                                >
                                    {/* The `dangerouslySetInnerHTML` is safe to use in this context. */}
                                    {/* The HTML in the response from Page Designer API is already sanitized. */}
                                    <Box
                                        dangerouslySetInnerHTML={{
                                            __html: text_headline
                                        }}
                                    />
                                </Text>
                            </Box>
                        )}
                        {text_description && (
                            <Box>
                                <Text
                                    as="span"
                                    className={'image-with-text-text-underneath'}
                                    fontSize="md"
                                    fontWeight="normal"
                                    lineHeight="base"
                                >
                                    {/* The `dangerouslySetInnerHTML` is safe to use in this context. */}
                                    {/* The HTML in the response from Page Designer API is already sanitized. */}
                                    <Box
                                        dangerouslySetInnerHTML={{
                                            __html: text_description
                                        }}
                                    />
                                </Text>
                            </Box>
                        )}
                    </Text>
                )}
            </Box>
        </Box>
    )
}

ImageWithText.propTypes = {
    ITCLink: PropTypes.string,
    ITCText: PropTypes.string,
    text_headline: PropTypes.string,
    text_description: PropTypes.string,
    image: PropTypes.shape({
        _type: PropTypes.string,
        focalPoint: PropTypes.shape({
            _type: PropTypes.string,
            x: PropTypes.number,
            y: PropTypes.number
        }),
        metaData: PropTypes.shape({
            _type: PropTypes.string,
            height: PropTypes.number,
            width: PropTypes.number
        }),
        url: PropTypes.string,
        src: PropTypes.string || PropTypes.object
    }).isRequired,
    heading: PropTypes.string,
    alt: PropTypes.string
}

export default ImageWithText
