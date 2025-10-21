/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import React, {useMemo, useState, useEffect} from 'react'
import PropTypes from 'prop-types'
import Slider from 'react-slick'
import InnerImageZoom from 'react-inner-image-zoom'
import {Helmet} from 'react-helmet'
import {Global, css} from '@emotion/react'

// Chakra Components
import {
    AspectRatio,
    Box,
    Img,
    Flex,

    // Hooks
    Skeleton as ChakraSkeleton,
    Grid,
    GridItem,
    useMultiStyleConfig,
    useBreakpointValue
} from '@salesforce/retail-react-app/app/components/shared/ui'
import {findImageGroupBy} from '@salesforce/retail-react-app/app/utils/image-groups-utils'
// preferences
import {useSiteCustomPreferences} from '../../hooks/use-site-custom-preferences'

const LARGE = 'large'
/**
 * The skeleton representation of the image gallery component. Use this component while
 * you are waiting for product data to be returnd from the server.
 */
export const Skeleton = ({size}) => {
    const styles = useMultiStyleConfig('ImageGallery', {size})
    return (
        <Box data-testid="sf-image-gallery-skeleton">
            <Flex flexDirection="column">
                <AspectRatio ratio={1} {...styles.heroImageSkeleton}>
                    <ChakraSkeleton />
                </AspectRatio>
                <Flex>
                    {new Array(4).fill(0).map((_, index) => (
                        <AspectRatio ratio={1} {...styles.thumbnailImageSkeleton} key={index}>
                            <ChakraSkeleton />
                        </AspectRatio>
                    ))}
                </Flex>
            </Flex>
        </Box>
    )
}

Skeleton.propTypes = {
    size: PropTypes.bool
}

/**
 * The image gallery displays a hero image and thumbnails below it. You can control which
 * image groups that are use by passing in the current selected variation values.
 */
const ImageGallery = ({
    imageGroups = [],
    selectedVariationAttributes = {},
    lazy = false,
    isSingleVariantTile
}) => {
    // Get the 'hero' image for the current variation.
    const heroImageGroup = useMemo(
        () =>
            findImageGroupBy(imageGroups, {
                viewType: LARGE,
                selectedVariationAttributes
            }),
        [selectedVariationAttributes]
    )

    /* IMP : Condition of display differ layout of images
     * Single image without zoom
     * Side by side image with zoom
     * Image with Slider for products having multiple image in PLP
     */
    const heroImage = heroImageGroup?.images
    const isOneImage = heroImage.length <= 1
    const loadingStrategy = lazy ? 'lazy' : 'eager'
    const isDevice = useBreakpointValue({base: true, lg: false})
    const sliderSettings = {
        dots: false,
        speed: 500,
        slidesToShow: 1,
        slidesToScroll: 1,
        infinite: true,
        arrows: true
    }
    if (isDevice) {
        sliderSettings.dots = true
    } else {
        sliderSettings.dots = false
    }

    const sliderStyles = useMultiStyleConfig('SlickImageOverride')
    const {getcustomPreferencevalue} = useSiteCustomPreferences()
    const enableZoom = getcustomPreferencevalue('pwaEnableZoom')

    const SliderStyles = () => (
        <Global
            styles={css`
                .product-hero-image-section:hover .slick-arrow {
                    display: block !important;
                }

                .product-hero-image-section .slick-prev:before,
                .product-hero-image-section .slick-next:before {
                    color: #000 !important;
                    background: #fff;
                    border: 1px solid #000;
                    font-family: monospace !important;
                    line-height: 30px !important;
                    width: 100%;
                    height: 100%;
                    display: inline-block;
                    font-size: 20px !important;
                }
            `}
        />
    )

    const [hoveredIndex, setHoveredIndex] = useState(null)
    const [isArrowHovered, setIsArrowHovered] = useState(false)
    const handleMouseEnter = (index) => {
        if (!isArrowHovered) {
            setHoveredIndex(index)
        }
    }

    const handleMouseLeave = () => {
        setHoveredIndex(null)
    }

    const handleArrowMouseEnter = () => {
        setIsArrowHovered(true)
    }

    const handleArrowMouseLeave = () => {
        setIsArrowHovered(false)
    }
    useEffect(() => {
        const arrows = document.querySelectorAll('.slick-arrow')
        arrows.forEach((arrow) => {
            arrow.addEventListener('mouseenter', handleArrowMouseEnter)
            arrow.addEventListener('mouseleave', handleArrowMouseLeave)
        })

        return () => {
            arrows.forEach((arrow) => {
                arrow.removeEventListener('mouseenter', handleArrowMouseEnter)
                arrow.removeEventListener('mouseleave', handleArrowMouseLeave)
            })
        }
    }, [])

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            const zoomableImage = e.currentTarget.querySelector('.iiz__btn')
            if (zoomableImage) {
                zoomableImage.click()
            }
        }
    }

    return (
        <>
            <Helmet>
                <link
                    rel="stylesheet"
                    type="text/css"
                    href="https://cdnjs.cloudflare.com/ajax/libs/slick-carousel/1.6.0/slick.min.css"
                />

                <link
                    rel="stylesheet"
                    type="text/css"
                    href="https://cdnjs.cloudflare.com/ajax/libs/slick-carousel/1.6.0/slick-theme.min.css"
                />
                <link
                    rel="stylesheet"
                    type="text/css"
                    href="https://cdn.jsdelivr.net/npm/custom-react-inner-image-zoom@3.0.6/lib/InnerImageZoom/styles.css"
                />
            </Helmet>
            <Box className="product-hero-image-section">
                {/* In PDP : Device - Multiple image - Slider with zoom */}

                {isDevice && !isSingleVariantTile ? (
                    !isOneImage ? (
                        <Slider {...sliderSettings} sx={sliderStyles}>
                            {heroImage.map((image, index) => (
                                <Box
                                    key={index}
                                    data-testid="heroimage-gallery"
                                    tabIndex={0}
                                    onKeyDown={(e) => handleKeyDown(e, image)}
                                >
                                    {enableZoom ? (
                                        <InnerImageZoom
                                            src={image.disBaseLink || image}
                                            imgAttributes={{alt: image.alt}}
                                            tabIndex={0}
                                            role="button"
                                            aria-label="Zoom into image"
                                        />
                                    ) : (
                                        <Img
                                            src={image.disBaseLink || image}
                                            loading={loadingStrategy}
                                            alt={image.alt}
                                            tabIndex={0}
                                        />
                                    )}
                                </Box>
                            ))}
                        </Slider>
                    ) : (
                        heroImage.map((image, index) => (
                            <Box
                                key={index}
                                data-testid="heroimage-gallery"
                                tabIndex={0}
                                onKeyDown={(e) => handleKeyDown(e, image)}
                            >
                                {enableZoom ? (
                                    <InnerImageZoom
                                        src={image.disBaseLink || image}
                                        imgAttributes={{alt: image.alt}}
                                        tabIndex={0}
                                        role="button"
                                        aria-label="Zoom into image"
                                    />
                                ) : (
                                    <Img
                                        src={image.disBaseLink || image}
                                        loading={loadingStrategy}
                                        alt={image.alt}
                                        tabIndex={0}
                                    />
                                )}
                            </Box>
                        ))
                    )
                ) : !isOneImage && !isSingleVariantTile ? ( // PDP: multi images side by side view with zoom
                    <Grid templateColumns={{base: '1fr', md: 'repeat(2, 1fr)'}} gap={[0, 0, 4, 4]}>
                        {heroImage.map((image, index) => {
                            return (
                                <GridItem
                                    boxShadow={{base: '0', md: 'lg'}}
                                    key={index}
                                    data-testid="heroimage-gallery"
                                    tabIndex={0}
                                    onKeyDown={(e) => handleKeyDown(e, image)}
                                >
                                    {enableZoom ? (
                                        <InnerImageZoom
                                            src={image.disBaseLink || image}
                                            imgAttributes={{alt: image.alt}}
                                            tabIndex={0}
                                            role="button"
                                            aria-label="Zoom into image"
                                        />
                                    ) : (
                                        <Img
                                            src={image.disBaseLink || image}
                                            loading={loadingStrategy}
                                            alt={image.alt}
                                            tabIndex={0}
                                        />
                                    )}
                                </GridItem>
                            )
                        })}
                    </Grid>
                ) : isSingleVariantTile && !isOneImage ? ( // PLP - Multi image with Slider no Zoom
                    <Box sx={sliderStyles}>
                        <SliderStyles />
                        {/* SliderStyles - to display of arrow on hover, since onhover desnot work with Chakra sx */}
                        <Slider {...sliderSettings}>
                            {heroImage.map((image, index) => (
                                <Box
                                    key={index}
                                    data-testid="heroimage-gallery"
                                    tabIndex={0}
                                    onMouseEnter={() => handleMouseEnter(index)}
                                    onMouseLeave={handleMouseLeave}
                                    onKeyDown={(e) => handleKeyDown(e, image)}
                                >
                                    <AspectRatio ratio={40 / 45}>
                                        <Img
                                            data-testid="heroimage-gallery"
                                            tabIndex={0}
                                            src={
                                                hoveredIndex === 0 && index === 0
                                                    ? heroImage[1].disBaseLink || heroImage[1].link
                                                    : image.disBaseLink || image.link
                                            }
                                            loading={loadingStrategy}
                                            alt={image.alt}
                                            onKeyDown={(e) => handleKeyDown(e, image)}
                                        />
                                    </AspectRatio>
                                </Box>
                            ))}
                        </Slider>
                    </Box>
                ) : (
                    // PLP & PDP if only one image present
                    <Flex justifyContent="center" alignItems="center">
                        {heroImage.map((image, index) => {
                            return (
                                <Box
                                    boxShadow={{base: '0', md: 'lg'}}
                                    key={index}
                                    data-testid="heroimage-gallery"
                                    tabIndex={0}
                                    maxWidth={{base: '100%', md: '60%'}}
                                    onKeyDown={(e) => handleKeyDown(e, image)}
                                >
                                    {enableZoom ? (
                                        <InnerImageZoom
                                            src={image.disBaseLink || image}
                                            imgAttributes={{alt: image.alt}}
                                            tabIndex={0}
                                            role="button"
                                            aria-label="Zoom into image"
                                        />
                                    ) : (
                                        <Img
                                            src={image.disBaseLink || image}
                                            loading={loadingStrategy}
                                            alt={image.alt}
                                            tabIndex={0}
                                        />
                                    )}
                                </Box>
                            )
                        })}
                    </Flex>
                )}
            </Box>
        </>
    )
}

ImageGallery.propTypes = {
    /**
     * The images array to be rendered
     */
    imageGroups: PropTypes.array,
    /**
     * The current selected variation values
     */
    selectedVariationAttributes: PropTypes.object,
    /**
     * Size of the Image gallery, this will be used to determined the max width from styles
     */
    size: PropTypes.string,
    /**
     * Determines whether the image will be lazy loaded or not
     */
    lazy: PropTypes.bool,
    /*
     * Condition for ProductTile type 2 (only color swatch display)
     */
    isSingleVariantTile: PropTypes.bool
}

export default ImageGallery
