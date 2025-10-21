/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
export default {
    parts: [
        'footer',
        'footerHeading',
        'footerContent',
        'footerSubscribeSection',
        'footerEmail',
        'footerSocialIcons',
        'footerLocaleSelector',
        'footerLinks',
        'newsLetterEmailContainer',
        'newsLetterEmailInput',
        'newsLetterSubmitbtn'
    ],
    baseStyle: {
        footer: {
            direction: 'column',
            padding: '20px'
        },
        footerHeading: {
            cursor: 'pointer',
            fontSize: '30px',
            fontWeight: '900',
            letterSpacing: '5px',
            textTransform: 'uppercase',
            alignItems: 'center',
            justifyContent: 'center'
        },
        footerContent: {
            padding: '20px',
            fontSize: '0.75rem'
        },
        footerSubscribeSection: {
            direction: 'column'
        },
        footerEmail: {
            width: '100%'
        },
        footerSocialIcons: {
            width: '100%'
        },
        footerLocaleSelector: {
            display: 'inline-block'
        },
        footerLinks: {
            justifyContent: 'space-between'
        },
        newsLetterEmailContainer: {
            bg: 'white',
            borderRadius: 'md',
            overflow: 'hidden',
            alignItems: 'center'
        },
        newsLetterEmailInput: {
            border: 'none',
            outline: 'none',
            fontSize: '14px',
            color: 'black',
            _placeholder: {
                color: 'gray.500'
            },
            flex: '1',
            px: '4'
        },
        newsLetterSubmitbtn: {
            bg: 'gray.600',
            color: 'white',
            px: 4,
            _hover: {
                bg: 'gray.700'
            }
        }
    }
}
