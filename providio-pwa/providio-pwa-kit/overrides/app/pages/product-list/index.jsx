/*
 * Copyright (c) 2022, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import React from 'react'
import {useLocation, useParams} from 'react-router-dom'
import {usePages} from '@salesforce/commerce-sdk-react'

// Components
import {Box} from '@salesforce/retail-react-app/app/components/shared/ui'
import CategoryContent from './partials/category-content'
import {Page} from '@salesforce/commerce-sdk-react/components'

// Others
import {HTTPNotFound, HTTPError} from '@salesforce/pwa-kit-react-sdk/ssr/universal/errors'

import PLProductList from '../../page-designer/components/dynamic/product-list'
import CategoryBanner from '../../page-designer/components/dynamic/category-banner'
import GiftCertificate from '../gift-certificate'

const PAGEDESIGNER_TO_COMPONENT = {
    'dynamic.productList': PLProductList,
    'dynamic.dynamicCategoryBanner': CategoryBanner
}
/*
 * This is a simple product listing page. It displays a paginated list
 * of product hit objects. Allowing for sorting and filtering based on the
 * allowable filters and sort refinements.
 */
const ProductList = () => {
    // Using destructuring to omit properties; we must rename `isLoading` because we use a different
    // `isLoading` later in this function.
    const location = useLocation()
    const urlParams = new URLSearchParams(location.search)
    let searchQuery = urlParams.get('q')
    const isSearch = !!searchQuery
    const params = useParams()
    const {data: pdPage, error} = usePages({
        parameters: {
            aspectTypeId: 'plp',
            categoryId: params.categoryId,
            aspectAttributes: '{"category":"' + params.categoryId + '"}'
        }
    })
    if (params.categoryId == 'gift-certificates') {
        return <GiftCertificate />
    }
    if (error && !isSearch) {
        let ErrorClass = error.response?.status === 404 ? HTTPNotFound : HTTPError
        throw new ErrorClass(error.response?.statusText)
    }
    const isPageDesignerPage = pdPage?.data?.length > 0
    if (isPageDesignerPage) {
        return (
            <Box layerStyle={'page'}>
                <Page page={pdPage.data[0]} components={PAGEDESIGNER_TO_COMPONENT} />
            </Box>
        )
    } else {
        return <CategoryContent />
    }
}

export default ProductList
