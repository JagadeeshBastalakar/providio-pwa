/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
export default {
    global: {
        'html, body': {
            background: 'bodybgColor',
            color: 'textColor',
            fontFamily: `'Source Sans Pro', sans-serif`,
            fontSize: 'md'
        },
        '.page-color-inverted-theme': {
            background: 'bodybgColorInverted',
            color: 'textColorInverted'
        },
        body: {
            minHeight: '100vh'
        },
        '.react-target': {
            display: 'flex',
            minHeight: '100vh'
        },
        a: {
            color: 'linkColor',
            _hover: {
                textDecoration: 'none !important',
                _disabled: {color: 'gray.900'}
            }
        },
        'a.blackColor': {
            color: 'black',
            _hover: {
                color: 'linkColor'
            }
        },
        '.crunchyTheme .svg-filter-color': {
            // used to change color of svg
            filter: 'invert(1)'
        },
        '.crunchyTheme [data-testid="login-page"], .crunchyTheme [data-testid="reset-password-page"]':
            {
                color: 'black'
            },
        '#login-form p, .register-form p, .crunchyTheme [data-testid="login-page"] p, .crunchyTheme [data-testid="reset-password-page"] p, [data-testid="sf-auth-modal-form"] p':
            {
                // to avoid override, used id
                lineHeight: '32px'
            },
        '.color-black': {
            // do not change the value, if required remove className in component level
            color: 'black !important'
        },
        '.white-color': {
            // do not change the value, if required remove className in component level
            color: 'white'
        },
        '.crunchyTheme .text-color-invert': {
            // used for crunchy theme
            color: 'textColorInverted'
        },
        '.crunchyTheme [data-testid="wishlist-button"]': {
            color: 'textColorInvert',
            background: 'bodybgColorInverted'
        },
        '.crunchyTheme .text-color': {
            color: 'textColor'
        },
        '[data-status="success"]': {
            color: 'successAlertPopColor'
        },
        '[data-status="error"]': {
            color: 'errorAlertPopColor'
        },
        '.chakra-alert[data-status="success"]': {
            bg: 'toastBgColor !important'
        },
        '.chakra-alert__icon[data-status="success"]': {
            color: 'successAlertPopColor !important'
        },
        '.chakra-alert[data-status="success"] button[aria-label="Close"] .chakra-icon': {
            color: 'successAlertPopColor'
        },
        '.page-not-found .chakra-button ': {
            color: 'rgb(120, 50, 0)'
        }
    }
}
