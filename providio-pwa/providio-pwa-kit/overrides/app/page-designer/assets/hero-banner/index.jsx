/*
 * Copyright (c) 2023, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React from 'react'
import PropTypes from 'prop-types'
import {Helmet} from 'react-helmet'
import {
    Box,
    Button,
    Container,
    Stack,
    Heading,
    ButtonGroup
} from '@salesforce/retail-react-app/app/components/shared/ui'
import Link from '@salesforce/retail-react-app/app/components/link'
import {
    getButtonStyle,
    getAlignment,
    getHeight,
    customCategoryUrlBuilder
} from '../../../utils/custom-utils'

/**
 * Image with text component
 *
 * @param {object} props
 * @param {string} - props.ITCLink - Image Link.
 * @param {string} - props.ITCText - Text Below Image.
 * @param {image} - props.image - Image.
 * @param {string} - props.heading - Text Overlay.
 * @param {string} - props.alt - The image alt text shown by the component.
 * @returns {React.ReactElement} - HeroBanner component.
 */
export const HeroBanner = ({
    buttonText,
    buttonTextSecondary,
    subtitle,
    desktopCategoryImage,
    mobileCategoryImage,
    description,
    title,
    categoryLink,
    categorySecondaryLink,
    imageBlockHeight,
    desktopTextAlignment,
    mobileTextAlignment,
    buttonStyle,
    buttonStyleSecondary,
    title_font_Size,
    hoverGradient,
    backgroundGradient
}) => {
    const onHeroBannerHover = {
        ':hover': {
            transition: 'bottom 0.2s ease-out',
            bg: 'linear-gradient(to bottom, transparent 0%, black 100%)'
        }
    }

    const desktopImageUrl = desktopCategoryImage?.src?.mobile
        ? encodeURI(desktopCategoryImage.src.mobile)
        : desktopCategoryImage?.url
        ? encodeURI(desktopCategoryImage.url)
        : ''

    const mobileImageUrl = mobileCategoryImage?.src?.mobile
        ? encodeURI(mobileCategoryImage.src.mobile)
        : mobileCategoryImage?.url
        ? encodeURI(mobileCategoryImage.url)
        : ''

    return (
        <>
            <Helmet>
                {/* Preload desktop image */}
                {desktopImageUrl && (
                    <link
                        rel="preload"
                        href={desktopImageUrl}
                        as="image"
                        media="(min-width: 48em)"
                        fetchPriority="high"
                    />
                )}
                {/* Preload mobile image */}
                {mobileImageUrl && (
                    <link
                        rel="preload"
                        href={mobileImageUrl}
                        as="image"
                        media="(max-width: 47.99em)"
                        fetchPriority="high"
                    />
                )}
            </Helmet>
            <Box
                position="relative"
                backgroundPosition="center"
                backgroundRepeat="no-repeat"
                backgroundSize="cover"
                backgroundImage={{
                    base: mobileImageUrl,
                    lg: desktopImageUrl
                }}
            >
                {/* This is the block you need to change, to customize the caption */}
                <Container
                    size="container.lg"
                    height={getHeight(imageBlockHeight)}
                    position="relative"
                    sx={hoverGradient ? onHeroBannerHover : ''}
                    bg={
                        backgroundGradient
                            ? 'linear-gradient(to bottom, transparent 0%, black 100%)'
                            : ''
                    }
                >
                    <Stack
                        pos="absolute"
                        top="50%"
                        left={{
                            base: getAlignment(mobileTextAlignment),
                            md: getAlignment(desktopTextAlignment)
                        }}
                        transform="translate(-50%, -50%)"
                        gap="0"
                    >
                        <Box
                            fontWeight="normal"
                            fontSize="xl"
                            color="white"
                            textAlign="center"
                            py="1.5rem"
                        >
                            {subtitle}
                        </Box>

                        <Heading
                            fontWeight="bolder"
                            fontSize={getHeight(title_font_Size)}
                            color="white"
                            textAlign="center"
                            lineHeight="50px"
                        >
                            {title}
                        </Heading>
                        <Box
                            fontWeight="normal"
                            fontSize="xl"
                            color="white"
                            textAlign="center"
                            py="1.5rem"
                        >
                            {description}
                        </Box>
                        <ButtonGroup gap="4" justifyContent="center">
                            <Button
                                variant="primary"
                                borderRadius={getButtonStyle(buttonStyle)}
                                as={Link}
                                to={customCategoryUrlBuilder(categoryLink)}
                                color="textColor"
                            >
                                {buttonText}
                            </Button>
                            {buttonTextSecondary && categorySecondaryLink && (
                                <Button
                                    variant="primary"
                                    borderRadius={getButtonStyle(buttonStyleSecondary)}
                                >
                                    <Link
                                        color="white"
                                        href={customCategoryUrlBuilder(categorySecondaryLink)}
                                    >
                                        {buttonTextSecondary}
                                    </Link>
                                </Button>
                            )}
                        </ButtonGroup>
                    </Stack>
                </Container>
            </Box>
        </>
    )
}

HeroBanner.propTypes = {
    ITCLink: PropTypes.string,
    title: PropTypes.string,
    description: PropTypes.string,
    subtitle: PropTypes.string,
    buttonText: PropTypes.string,
    buttonTextSecondary: PropTypes.string,
    desktopCategoryImage: PropTypes.shape({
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
    mobileCategoryImage: PropTypes.shape({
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
    }),
    categoryLink: PropTypes.string,
    categorySecondaryLink: PropTypes.string,
    imageBlockHeight: PropTypes.string,
    desktopTextAlignment: PropTypes.string,
    mobileTextAlignment: PropTypes.string,
    buttonStyle: PropTypes.string,
    buttonStyleSecondary: PropTypes.string,
    title_font_Size: PropTypes.string,
    hoverGradient: PropTypes.bool,
    backgroundGradient: PropTypes.bool
}

export default HeroBanner
