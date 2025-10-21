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
        image: {
            ratio: 1
        },
        link: {
            display: 'block'
        },
        price: {},
        title: {
            fontWeight: 600,
            color: 'primaryColor',
            marginLeft: '8px'
        },
        pdTitle: {
            fontWeight: 600,
            color: 'primaryColor',
            marginLeft: '8px',
            minHeight: '75px'
        },
        rating: {},
        variations: {},
        badgeGroup: {
            position: 'absolute',
            top: 2,
            left: 2
        },
        tileSwatchWrapper: {
            position: 'absolute',
            backgroundColor: '#d8e6fecc',
            top: '66%',
            width: '100%'
        },
        pdTileSwatchWrapper: {
            position: 'absolute',
            backgroundColor: '#d8e6fecc',
            bottom: 0,
            width: '100%'
        },
        tileDetails: {
            textAlign: 'left'
        },
        qvButtonAside: {
            width: 'auto',
            height: '7',
            borderRadius: '3rem'
        },
        twoColumnBox: {
            display: 'flex',
            alignItems: 'center'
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
        'showBadge',
        'tileDetails'
    ]
}
