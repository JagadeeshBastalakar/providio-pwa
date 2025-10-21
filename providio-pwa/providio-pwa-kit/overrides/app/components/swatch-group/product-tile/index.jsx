/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import React from 'react'
import PropTypes from 'prop-types'
import {
    Flex,
    Box,
    HStack,
    useStyleConfig
} from '@salesforce/retail-react-app/app/components/shared/ui'
import {noop} from '@salesforce/retail-react-app/app/utils/utils'

/**
 * SwatchGroup allows you to create a list of swatches
 * Each Swatch is a link with will direct to a href passed to them
 */
const TileSwatchGroup = (props) => {
    const {
        displayName,
        children,
        value: selectedValue,
        label = '',
        isSingleVariantTile,
        variant = 'square',
        onChange = noop
    } = props
    const styles = useStyleConfig('ProductTileSwatch')
    return (
        <Flex {...styles.swatchGroup} role="radiogroup" aria-label={label} className="swatch-group">
            <HStack {...styles.swatchLabel}>
                {!isSingleVariantTile && (
                    <Box fontWeight="semibold" fontSize="sm">{`${label}:`}</Box>
                )}

                <Box fontSize="sm">{displayName}</Box>
            </HStack>
            <Flex {...styles.swatchesWrapper}>
                {React.Children.map(children, (child) => {
                    const childValue = child.props.value

                    return React.cloneElement(child, {
                        selected: childValue === selectedValue,
                        variant,
                        onChange
                    })
                })}
            </Flex>
        </Flex>
    )
}

TileSwatchGroup.displayName = 'TileSwatchGroup'

TileSwatchGroup.propTypes = {
    /**
     * The attribute name of the swatch group. E.g color, size
     */
    label: PropTypes.string,
    /**
     * The selected Swatch value.
     */
    value: PropTypes.string,
    /**
     * The display value of the selected option
     */
    displayName: PropTypes.string,
    /**
     * The Swatch options to choose between
     */
    children: PropTypes.array,
    /**
     * The shape of the swatches
     */
    variant: PropTypes.oneOf(['square', 'circle']),
    /**
     * This function is called when a new option is selected
     */
    onChange: PropTypes.func,
    /*
     * Condition for ProductTile type 2 (only color swatch display)
     */
    isSingleVariantTile: PropTypes.bool
}

export default TileSwatchGroup
