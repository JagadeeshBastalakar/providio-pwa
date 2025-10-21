/*
 * Copyright (c) 2023, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React from 'react'
import PropTypes from 'prop-types'
import {Helmet} from 'react-helmet'
import {Img, Box, Text, Heading, Link} from '@salesforce/retail-react-app/app/components/shared/ui'
import {regionPropType} from '@salesforce/commerce-sdk-react/components'
import {customCategoryUrlBuilder} from '../../../utils/custom-utils'
import Slider from 'react-slick'

/**
 * Display child components in a carousel slider manner. Configurations include the number of
 * children to display in view as well as whether or not to show controls and position indicators.
 *
 * @param {PageProps} props
 * @param {string} props.textHeading - Heading text for the carousel.
 * @param {boolean} props.xsCarouselIndicators - Show/Hide carousel indicators/pips on "xs" screens.
 * @param {boolean} props.smCarouselIndicators - Show/Hide carousel indicators/pips on "sm" screens.
 * @param {boolean} props.mdCarouselIndicators - Show/Hide carousel indicators/pips on "md" screens.
 * @param {boolean} props.xsCarouselControls - Show/Hide carousel forward/back controls on "xs" screens.
 * @param {boolean} props.smCarouselControls - Show/Hide carousel forward/back controls on "sm" screens.
 * @param {number} props.xsCarouselSlidesToDisplay - Number of children that will be rendered in view on "xs" screens.
 * @param {number} props.smCarouselSlidesToDisplay - Number of children that will be rendered in view on "sm" screens.
 * @param {number} props.mdCarouselSlidesToDisplay - Number of children that will be rendered in view on "md" screens.
 * @param {Object []} props.region - The regions passed internally to this component by the `commerce-sdk-react` Page component.
 * @returns {React.ReactElement} - Carousel component.
 */
export const Carousel = (props = {}) => {
    const {
        textHeadline,
        xsCarouselIndicators,
        smCarouselIndicators,
        mdCarouselIndicators,
        xsCarouselControls,
        smCarouselControls,
        xsCarouselSlidesToDisplay,
        smCarouselSlidesToDisplay,
        mdCarouselSlidesToDisplay,
        regions
    } = props

    const components = regions[0]?.components || []

    // Custom Slider Styling
    const sliderCustomStyle = {
        '.slick-arrow': {
            zIndex: '1'
        },
        '.slick-slider .slick-next': {
            right: '50px !important'
        },
        '.slick-slider .slick-prev': {
            left: '15px !important'
        },
        '.slick-dots': {
            position: 'unset'
        },
        '.slick-next:before, .slick-prev:before': {
            fontSize: '55px',
            color: 'white'
        },
        '.slick-slide img': {
            display: 'inline-block'
        },
        '.slick-slide > div': {
            textAlign: 'center',
            background: '#EEEEEE',
            marginX: '4px'
        }
    }

    const settings = {
        dots: mdCarouselIndicators,
        autoplay: true,
        infinite: true,
        arrows: true,
        speed: 500,
        slidesToShow: 4,
        slidesToScroll: 1,
        initialSlide: 0,
        responsive: [
            {
                breakpoint: 1024,
                settings: {
                    dots: mdCarouselIndicators,
                    slidesToShow: mdCarouselSlidesToDisplay,
                    slidesToScroll: 1
                    // infinite: true
                }
            },
            {
                breakpoint: 768,
                settings: {
                    dots: smCarouselIndicators,
                    slidesToShow: smCarouselSlidesToDisplay,
                    slidesToScroll: 1,
                    arrows: smCarouselControls
                }
            },
            {
                breakpoint: 640,
                settings: {
                    dots: xsCarouselIndicators,
                    slidesToShow: xsCarouselSlidesToDisplay,
                    slidesToScroll: 1,
                    arrows: xsCarouselControls
                }
            }
        ]
    }

    return (
        <Box className={'carousel'} data-testid="carousel" mt={'15px'}>
            {textHeadline && (
                <Heading as="h1" fontSize="xl" textAlign="center">
                    {textHeadline}
                </Heading>
            )}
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
            </Helmet>

            <Box mt={'15px'} width="100%" height="100%" overflow={'hidden'} sx={sliderCustomStyle}>
                <Slider {...settings}>
                    {components.map((component, index) => (
                        <Box key={index} data-testid="carousel">
                            <Box position="relative" cursor="pointer">
                                <Link href={customCategoryUrlBuilder(component.data.imageLink)}>
                                    <Img
                                        src={component.data.image.url}
                                        alt={component.data.text_headline}
                                        data-testid="carousel-image"
                                    />
                                </Link>
                            </Box>
                            <Box textAlign="center" mb={'10px'} color={'black'}>
                                <Heading as="h2" fontSize={25}>
                                    {component.data.text_headline}
                                </Heading>
                                <Text>{component.data.text_description}</Text>
                            </Box>
                        </Box>
                    ))}
                </Slider>
            </Box>
        </Box>
    )
}

Carousel.propTypes = {
    regions: PropTypes.arrayOf(regionPropType).isRequired,
    textHeadline: PropTypes.string,
    xsCarouselIndicators: PropTypes.bool,
    smCarouselIndicators: PropTypes.bool,
    mdCarouselIndicators: PropTypes.bool,
    xsCarouselControls: PropTypes.bool,
    smCarouselControls: PropTypes.bool,
    xsCarouselSlidesToDisplay: PropTypes.oneOf([1, 2, 3, 4, 5, 6]),
    smCarouselSlidesToDisplay: PropTypes.oneOf([1, 2, 3, 4, 5, 6]),
    mdCarouselSlidesToDisplay: PropTypes.oneOf([1, 2, 3, 4, 5, 6])
}

Carousel.displayName = 'Carousel'

export default Carousel
