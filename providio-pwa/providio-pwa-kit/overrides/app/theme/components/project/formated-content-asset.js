/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
export default {
    parts: ['contenAssetHeading', 'contentAssetContent', 'accordionItem', 'accordionButton'],
    baseStyle: {
        contentAssetHeading: {
            textAlign: 'left',
            fontSize: '0.8rem',
            fontWeight: '600'
        },
        contentAssetContent: {
            display: 'flex',
            fontSize: '1rem',
            padding: 0,
            lineHeight: '1.8rem'
        },
        accordionItem: {
            border: 'none',
            paddingBottom: '1rem'
        },
        accordionButton: {
            padding: '0'
        },
        footerHeading: {
            cursor: 'pointer',
            fontSize: '30px',
            fontWeight: '900',
            letterSpacing: '5px',
            textTransform: 'uppercase',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center'
        }
    }
}
