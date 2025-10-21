/*
 * Copyright (c) 2023, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React from 'react'
import PropTypes from 'prop-types'
import {
    Box,
    Image,
    Link as ChakraLink,
    Text
} from '@salesforce/retail-react-app/app/components/shared/ui'
import Link from '@salesforce/retail-react-app/app/components/link'
import {isAbsoluteURL} from '@salesforce/retail-react-app/app/page-designer/utils'

/**
 * Image with text component
 *
 * @param {object} props
 * @param {string} - props.ITCLink - Image Link.
 * @param {image} - props.image - Image.
 * @param {string} - props.text_headline - Text Overlay.
 * * @param {string} - props.text_alignment - Text Overlay.
 * @returns {React.ReactElement} - ImageWithText component.
 */
export const categoryTile = ({ITCLink, image, text_headline, category, text_alignment}) => {
    const hasCaption = text_headline
    const isAbsolute = isAbsoluteURL(ITCLink)
    const LinkWrapper = isAbsolute ? ChakraLink : Link
    const linkProps = isAbsolute ? {href: ITCLink} : {to: ITCLink}
    const categoryUrl = encodeURI(`/category/${category}`)

    return (
        <Box className={'image-with-text'}>
            <Box as="figure" className={'image-with-text-figure'}>
                <picture>
                    <source srcSet={image?.src?.tablet} media="(min-width: 48em)" />
                    <source srcSet={image?.src?.desktop} media="(min-width: 64em)" />
                    <LinkWrapper {...linkProps} href={categoryUrl}>
                        <Image
                            className={'image-with-text-image'}
                            data-testid={'image-with-text-image'}
                            src={image?.src?.mobile ? image?.src?.mobile : image?.url}
                            ignoreFallback={true}
                        />
                    </LinkWrapper>
                </picture>
            </Box>
            {hasCaption && (
                <Text as="figcaption">
                    {text_headline && (
                        <Box className={'image-with-text-heading-container'}>
                            <a href={categoryUrl}>
                                <Text
                                    as="span"
                                    className={'image-with-text-heading-text'}
                                    color="black"
                                    textAlign={text_alignment ? 'center' : ''}
                                >
                                    {/* The `dangerouslySetInnerHTML` is safe to use in this context. */}
                                    {/* The HTML in the response from Page Designer API is already sanitized. */}
                                    <Box
                                        dangerouslySetInnerHTML={{
                                            __html: text_headline
                                        }}
                                    />
                                </Text>
                            </a>
                        </Box>
                    )}
                </Text>
            )}
        </Box>
    )
}

categoryTile.propTypes = {
    ITCLink: PropTypes.string,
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
    text_headline: PropTypes.string,
    category: PropTypes.string,
    text_alignment: PropTypes.string
}

export default categoryTile
