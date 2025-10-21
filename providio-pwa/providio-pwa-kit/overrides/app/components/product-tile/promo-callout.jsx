/*
 * Copyright (c) 2024, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React, {useMemo} from 'react'
import PropTypes from 'prop-types'
import {Text} from '@salesforce/retail-react-app/app/components/shared/ui'
import {findLowestPrice} from '@salesforce/retail-react-app/app/utils/product-utils'

const PromoCallout = ({product}) => {
    const {promotion, data} = useMemo(() => findLowestPrice(product), [product])

    // NOTE: API inconsistency - with getProduct call, a variant does not have productPromotions
    const promos = data?.productPromotions ?? product?.productPromotions ?? []
    const promo = promotion ?? promos[0]

    // calloutMsg can be html string or just plain text
    return (
        <Text
            data-testid="promo-callout"
            style={{color: '#00891A', marginLeft: '8px', minHeight: '24px'}}
        >
            {promo?.calloutMsg}
        </Text>
    )
}

PromoCallout.propTypes = {
    product: PropTypes.object
}

export default PromoCallout
