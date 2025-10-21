/*
 * Copyright (c) 2022, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import React, {useEffect} from 'react'
import {usePage} from '@salesforce/commerce-sdk-react'
import {useLocation} from 'react-router-dom'

import LoadingSpinner from '@salesforce/retail-react-app/app/components/loading-spinner'

//Hooks
import useEinstein from '@salesforce/retail-react-app/app/hooks/use-einstein'
import useDatacloud from '@salesforce/retail-react-app/app/hooks/use-datacloud'
import {useServerContext} from '@salesforce/pwa-kit-react-sdk/ssr/universal/hooks'

// Project Components
import PDHomePage from '../../page-designer/pages/home'
import {HTTPError} from '@salesforce/pwa-kit-react-sdk/ssr/universal/errors'

// Constants
import {MAX_CACHE_AGE, PD_HOMEPAGE_ID} from '../../../app/constants'

/**
 * This is the home page (Page designer or regular) for Retail React App.
 * The page renders SEO metadata and a few promotion
 * categories and products, data is from local file.
 */
const Home = () => {
    const einstein = useEinstein()
    const datacloud = useDatacloud()
    const {pathname} = useLocation()
    const {res} = useServerContext()
    if (res) {
        res.set('Cache-Control', `s-maxage=${MAX_CACHE_AGE}`)
    }

    /******* Page designer Page based on page ID ****/
    const {
        data: page,
        error,
        isLoading
    } = usePage({
        parameters: {
            pageId: PD_HOMEPAGE_ID
        }
    })

    if (error && error?.response?.status !== 404) {
        throw new HTTPError(error.response?.statusText)
    }

    /**************** Einstein ****************/
    useEffect(() => {
        einstein.sendViewPage(pathname)
        datacloud.sendViewPage(pathname)
    }, [])

    const isPageDesignerPage = page?.regions?.length > 0
    if (isPageDesignerPage) {
        return <PDHomePage pdPage={page} />
    } else {
        {
            isLoading && <LoadingSpinner />
        }
    }
}

Home.getTemplateName = () => 'home'

export default Home
