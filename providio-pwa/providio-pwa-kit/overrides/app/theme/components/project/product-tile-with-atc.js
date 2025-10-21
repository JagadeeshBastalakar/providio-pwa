/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
export default {
    baseStyle: () => ({
        container: {
            position: 'relative',
            border: '1px solid #cccccc'
        },
        favIcon: {
            position: 'absolute',
            variant: 'unstyled',
            top: 1,
            right: 1,
            borderRadius: '50%',
            backgroundColor: 'transparent',
            boxShadow: '0px 4px 6px rgba(0, 0, 0, 0.1)',
            _hover: {backgroundColor: 'white'}
        },
        imageWrapper: {
            position: 'relative',
            marginBottom: 3
        },
        badgeGroup: {
            position: 'absolute',
            top: 2,
            left: 2
        },
        image: {
            ratio: 1
        },
        link: {
            display: 'block',
            _hover: {
                transform: 'scale(1.03)',
                boxShadow: 'md',
                transition: 'all 0.3s ease 0s'
            }
        },
        atc: {
            _hover: {
                transform: 'scale(1.03)',
                boxShadow: 'xl',
                transition: 'all 0.3s ease 0s',
                background: 'buttonHoverColor',
                color: 'white'
            }
        },
        price: {
            justifyContent: 'center',
            marginBottom: 2
        },
        title: {
            fontWeight: 600,
            textAlign: 'center',
            color: 'primaryColor'
        },
        rating: {},
        variations: {},
        tileSwatchWrapper: {
            position: 'absolute',
            backgroundColor: '#808080ab',
            top: '50%',
            width: '100%'
        },
        swatchToggleLink: {
            fontWeight: 'semibold',
            cursor: 'pointer',
            fontSize: 'sm',
            display: {base: 'none', md: 'none', lg: 'block'}
        },
        qvButton: {
            height: '9',
            position: 'absolute',
            bottom: '0',
            left: '0',
            width: '100%'
        },
        qvButtonAside: {
            width: 'auto',
            height: '7',
            borderRadius: '3rem'
        },
        atcButton: {
            height: '9',
            display: {base: 'none', md: 'none', lg: 'flex'},
            width: 'auto',
            borderRadius: '3rem',
            minW: '60%'
        }
    }),
    parts: [
        'container',
        'imageWrapper',
        'image',
        'price',
        'title',
        'rating',
        'variations',
        'atcButton',
        'showBadge'
    ]
}
