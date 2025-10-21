/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React, {Fragment} from 'react'
import {FormattedMessage} from 'react-intl'
import PropTypes from 'prop-types'
import {Flex, Button} from '@salesforce/retail-react-app/app/components/shared/ui'
import {AmexIcon, DiscoverIcon, LockIcon, MastercardIcon, VisaIcon} from '../../../components/icons'
import Link from '@salesforce/retail-react-app/app/components/link'

const CartCta = (props) => {
    const {isStripe, isAdyen} = props
    let checkoutUrl
    if (isStripe) {
        checkoutUrl = '/checkout/stripe'
    } else if (isAdyen) {
        checkoutUrl = '/checkout/adyen'
    } else {
        checkoutUrl = '/checkout'
    }

    return (
        <Fragment>
            <Button
                as={Link}
                to={checkoutUrl}
                width={{base: '95%', md: '95%', lg: '95%', xl: '100%'}}
                marginTop={[6, 6, 2, 2]}
                mb={4}
                rightIcon={<LockIcon />}
                variant="solid"
            >
                <FormattedMessage
                    defaultMessage="Proceed to Checkout"
                    id="cart_cta.link.checkout"
                />
            </Button>
            <Flex justify={'center'}>
                <VisaIcon height={8} width={10} mr={2} />
                <MastercardIcon height={8} width={10} mr={2} />
                <AmexIcon height={8} width={10} mr={2} />
                <DiscoverIcon height={8} width={10} mr={2} />
            </Flex>
        </Fragment>
    )
}

CartCta.propTypes = {
    isStripe: PropTypes.bool,
    isAdyen: PropTypes.bool
}
export default CartCta
