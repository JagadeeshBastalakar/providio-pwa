/*
 * Copyright (c) 2023, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React from 'react'
import PropTypes from 'prop-types'
import {Box} from '@salesforce/retail-react-app/app/components/shared/ui'
import {Component, regionPropType} from '@salesforce/commerce-sdk-react/components'
import {Helmet} from 'react-helmet'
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
export const BannerCarousel = (props = {}) => {
    const {regions} = props

    const components = regions[0]?.components || []

    // Custom Slider Styling
    const sliderCustomStyle = {
        '.slick-arrow': {
            zIndex: '1'
        },
        '.slick-slider .slick-next': {
            right: '4%',
            '@media (max-width: 992px)': {
                right: '6%'
            },
            '@media (max-width: 767px)': {
                right: '8%'
            }
        },
        '.slick-slider .slick-prev': {
            left: '1%',
            '@media (max-width: 767px)': {
                left: '-3%'
            }
        },
        '.slick-next:before, .slick-prev:before': {
            content: 'none'
        }
    }

    const SampleNextArrow = (props) => {
        const {className, onClick} = props
        return (
            <Box
                className={className}
                onClick={onClick}
                role="button"
                aria-label="Next Slide"
                onKeyDown={(e) => e.key === 'Enter' && onClick()}
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="60px"
                    height="60px"
                    viewBox="0 0 24 24"
                    fill="none"
                    tabIndex="0"
                >
                    <path
                        d="M10 7L15 12L10 17"
                        stroke="#8D8E90"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            </Box>
        )
    }

    function SamplePrevArrow(props) {
        const {className, onClick} = props
        return (
            <Box
                className={className}
                onClick={onClick}
                role="button"
                aria-label="Previous Slide"
                onKeyDown={(e) => e.key === 'Enter' && onClick()}
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="60px"
                    height="60px"
                    viewBox="0 0 24 24"
                    fill="none"
                    tabIndex="0"
                >
                    <path
                        d="M15 7L10 12L15 17"
                        stroke="#8D8E90"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            </Box>
        )
    }

    const settings = {
        infinite: true,
        speed: 500,
        slidesToShow: 1,
        slidesToScroll: 1,
        nextArrow: <SampleNextArrow />,
        prevArrow: <SamplePrevArrow />,
        responsive: [
            {
                breakpoint: 1024,
                settings: {
                    slidesToShow: 1,
                    slidesToScroll: 1
                }
            },
            {
                breakpoint: 768,
                settings: {
                    slidesToShow: 1,
                    slidesToScroll: 1
                }
            },
            {
                breakpoint: 640,
                settings: {
                    slidesToShow: 1,
                    slidesToScroll: 1
                }
            }
        ]
    }

    return (
        <Box className={'carousel'} position="relative" data-testid="carousel" mb={2}>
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
            <Box
                width="100%"
                height="100%"
                overflow={'hidden'}
                sx={sliderCustomStyle}
                className="slider-container"
            >
                <Slider {...settings}>
                    {components.map((component, index) => (
                        <Box key={index} data-testid="carousel">
                            <Component component={component} />
                        </Box>
                    ))}
                </Slider>
            </Box>
        </Box>
    )
}

BannerCarousel.propTypes = {
    regions: PropTypes.arrayOf(regionPropType).isRequired,
    textHeadline: PropTypes.string,
    xsCarouselIndicators: PropTypes.bool,
    smCarouselIndicators: PropTypes.bool,
    mdCarouselIndicators: PropTypes.bool,
    xsCarouselControls: PropTypes.bool,
    smCarouselControls: PropTypes.bool,
    xsCarouselSlidesToDisplay: PropTypes.oneOf([1, 2, 3, 4, 5, 6]),
    smCarouselSlidesToDisplay: PropTypes.oneOf([1, 2, 3, 4, 5, 6]),
    mdCarouselSlidesToDisplay: PropTypes.oneOf([1, 2, 3, 4, 5, 6]),
    className: PropTypes.string,
    onClick: PropTypes.func
}

BannerCarousel.displayName = 'Banner Carousel'

export default BannerCarousel
