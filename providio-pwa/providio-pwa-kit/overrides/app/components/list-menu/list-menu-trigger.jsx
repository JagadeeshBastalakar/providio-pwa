/*
 * Copyright (c) 2023, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import React, {forwardRef} from 'react'
import PropTypes from 'prop-types'
import {Link as RouteLink} from 'react-router-dom'

// Components
import {
    Box,
    PopoverTrigger,

    // Hooks
    useTheme
} from '@salesforce/retail-react-app/app/components/shared/ui'

// Project Components
import Link from '@salesforce/retail-react-app/app/components/link'

// Others
import {categoryUrlBuilder} from '@salesforce/retail-react-app/app/utils/url'
import {ChevronDownIcon} from '@salesforce/retail-react-app/app/components/icons'

const ChevronIconTrigger = forwardRef(function ChevronIconTrigger(props, ref) {
    return (
        <Box {...props} ref={ref}>
            <ChevronDownIcon />
        </Box>
    )
})

const ListMenuTrigger = ({item, name, isOpen, onOpen, onClose}) => {
    const theme = useTheme()
    const {baseStyle} = theme.components.ListMenu

    //Accessibility through the Keyboard
    const keyMap = {
        Escape: (e) => {
            e.preventDefault()
            onClose()
        },
        Enter: (e) => {
            e.preventDefault()
            onOpen()
        },
        Space: (e) => {
            e.preventDefault()
            onOpen()
        }
    }
    const handleKeyDown = (e) => {
        if (keyMap[e.key]) {
            keyMap[e.key](e)
        }
    }

    return (
        <Box {...baseStyle.listMenuTriggerContainer}>
            <Link
                as={RouteLink}
                to={categoryUrlBuilder(item)}
                onMouseOver={onOpen}
                onKeyDown={handleKeyDown}
                tabIndex={0}
                {...baseStyle.listMenuTriggerLink}
                {...{name: name + ' __'}}
                {...(isOpen ? baseStyle.listMenuTriggerLinkActive : {})}
                aria-expanded={isOpen}
                aria-haspopup="true"
                aria-label={`${name} menu`}
            >
                {name}
            </Link>

            <PopoverTrigger>
                <Link
                    as={RouteLink}
                    to={'#'}
                    onMouseOver={onOpen}
                    onKeyDown={handleKeyDown}
                    tabIndex={0}
                    {...baseStyle.listMenuTriggerLinkIcon}
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                    aria-label={`Open ${name} menu`}
                >
                    <ChevronIconTrigger {...baseStyle.selectedButtonIcon} />
                </Link>
            </PopoverTrigger>
        </Box>
    )
}

ListMenuTrigger.propTypes = {
    item: PropTypes.object,
    name: PropTypes.string,
    isOpen: PropTypes.bool,
    onOpen: PropTypes.func,
    onClose: PropTypes.func
}

export {ListMenuTrigger}
