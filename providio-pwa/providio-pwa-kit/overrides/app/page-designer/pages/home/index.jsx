/*
 * Copyright (c) 2023, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React, {useEffect} from 'react'
import PropTypes from 'prop-types'
import {useLocation} from 'react-router-dom'

// Components
import {Box} from '@salesforce/retail-react-app/app/components/shared/ui'
import {Page} from '@salesforce/commerce-sdk-react/components'

// Project Components
import Seo from '@salesforce/retail-react-app/app/components/seo'
// google-services
import {useGoogleServices} from '../../../google-services/hooks/use-google-services'
import {gsPageView} from '../../../google-services/gs-page-view'
import {useServerContext} from '@salesforce/pwa-kit-react-sdk/ssr/universal/hooks'
// power reviews
import {getPowerReviewAPIKeys, showTileRatings} from '../../../utils/power-reviews-utils'

// Constants
import {MAX_CACHE_AGE, STALE_WHILE_REVALIDATE} from '@salesforce/retail-react-app/app/constants'

// Custom Constants
import {DEFAULT_SITE_TITLE} from '../../../constants'

// Assets
import {
    ImageTile,
    HeroBanner,
    PercentageTile,
    categoryTile,
    ImageWithText,
    ImageWithLink,
    ImageWithTextWithOutOverlay,
    LoaltyProgram,
    VideoWithTextBanner,
    ProductTile,
    RichTextBox
} from '../../assets'

// Layouts
import {
    popularCategories,
    Carousel,
    percentageLayout,
    MobileGrid2r1c,
    MobileGrid3r1c,
    MobileGrid1r1c,
    BannerCarousel,
    ProductCarousel
} from '../../layouts'

// PageDesigner to Component
const PAGEDESIGNER_TO_COMPONENT = {
    'assets.imageTile': ImageWithText,
    'assets.percentageTile': PercentageTile,
    'assets.categorytile': categoryTile,
    'commerce_assets.photoTile': ImageTile,
    'commerce_assets.imageAndText': ImageWithText,
    'commerce_assets.imageWithLink': ImageWithLink,
    'commerce_assets.heroBanner': HeroBanner,
    'commerce_assets.loyaltyProgram': LoaltyProgram,
    'commerce_assets.videoWithTextBanner': VideoWithTextBanner,
    'commerce_assets.imageAndTextWithoutOverlay': ImageWithTextWithOutOverlay,
    'commerce_assets.editorialRichText': RichTextBox,
    'commerce_assets.productTile': ProductTile,
    'commerce_layouts.bannerCarousel': BannerCarousel,
    'commerce_layouts.popularCategories': popularCategories,
    'commerce_layouts.carousel': Carousel,
    'commerce_layouts.mobileGrid3r1c': MobileGrid3r1c,
    'commerce_layouts.mobileGrid2r1c': MobileGrid2r1c,
    'commerce_layouts.mobileGrid1r1c': MobileGrid1r1c,
    'commerce_layouts.percentageOffers': percentageLayout,
    'commerce_layouts.productCarousel': ProductCarousel
}

const PDHomePage = ({pdPage}) => {
    const {pathname} = useLocation()

    const {res} = useServerContext()
    if (res) {
        res.set(
            'Cache-Control',
            `s-maxage=${MAX_CACHE_AGE}, stale-while-revalidate=${STALE_WHILE_REVALIDATE}`
        )
    }

    /********** Google servies  ****************/
    const {addEvent, addLayer, gaMeasurementID, gtmID} = useGoogleServices()
    useEffect(() => {
        if (gaMeasurementID || gtmID) {
            const pageView = async () => {
                await gsPageView(
                    DEFAULT_SITE_TITLE,
                    pathname,
                    gaMeasurementID,
                    gtmID,
                    addEvent,
                    addLayer
                )
            }
            pageView()
        }
    }, [gaMeasurementID, gtmID])

    /**************** power Reviews****************/
    useEffect(() => {
        const getRatings = async () => {
            const result = await getPowerReviewAPIKeys()
            if (!result) return
            if (result) {
                await showTileRatings(result)
            }
        }
        getRatings()
    }, [])

    return (
        <Box layerStyle={'fullWidthpage'} pb={10}>
            <Seo
                title="Home Page"
                description="Commerce Cloud Retail React App"
                keywords="Commerce Cloud, Retail React App, React Storefront"
            />
            <Page page={pdPage} components={PAGEDESIGNER_TO_COMPONENT} />
        </Box>
    )
}

PDHomePage.propTypes = {
    /**
     * The current react router match object. (Provided internally)
     */
    pdPage: PropTypes.object
}

export default PDHomePage
