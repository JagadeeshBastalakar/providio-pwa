/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React from 'react'
import {useMemo} from 'react'
import {
    useMultiStyleConfig,
    Box,
    Flex,
    useBreakpointValue,
    Divider
} from '@salesforce/retail-react-app/app/components/shared/ui'
import FormatedContentAsset from '../../pages/content-detail/formated-content-asset'
import useMultiSite from '@salesforce/retail-react-app/app/hooks/use-multi-site'
import {useContentAsset} from '../../hooks/use-content-asset'
import {getConfig} from '@salesforce/pwa-kit-runtime/utils/ssr-config'

// Sfmc
import Subscribe from './subscribe'

const Footer = () => {
    const isDesktop = useBreakpointValue({base: false, md: false, lg: true})
    const isMobile = useBreakpointValue({base: true, md: false, lg: false})
    const styles = useMultiStyleConfig('Footer')
    const {locale} = useMultiSite()
    const config = getConfig()

    const contentAssetIds = config.app.contentAssets.Ids || []
    const contentAssets = useContentAsset(contentAssetIds, locale?.id)
    const socialIconsContent = useMemo(() => {
        return contentAssets?.['footer-social-icons-pwa']?.body || ''
    }, [contentAssets])

    const footerLinksContent = useMemo(() => {
        return contentAssets?.['footer-all-links-pwa']?.body || ''
    }, [contentAssets])

    return (
        <Flex
            className={'footer'}
            backgroundColor="primaryColor"
            color="textColor"
            {...styles.footer}
        >
            <Flex
                className={'footer-content'}
                {...styles.footerContent}
                gap={isMobile ? '2rem' : '3rem'}
                direction={isDesktop ? 'row' : 'column-reverse'}
            >
                <Flex
                    className={'footer-subscribe-section'}
                    {...styles.footerSubscribeSection}
                    width={isDesktop ? '30%' : '100%'}
                    gap={5}
                >
                    <Subscribe />
                    <Box className={'footer-social-icons'} {...styles.footerSocialIcons}>
                        <div dangerouslySetInnerHTML={{__html: socialIconsContent}} />
                    </Box>
                </Flex>

                {isDesktop && <Divider orientation={'vertical'} />}

                <Flex
                    className={'footer-links'}
                    direction={isDesktop ? 'row' : 'column'}
                    width={isDesktop ? '60%' : '100%'}
                    lineHeight={isDesktop ? '2.5rem' : '1.5rem'}
                    {...styles.footerLinks}
                >
                    <Box>
                        <FormatedContentAsset content={footerLinksContent} />
                    </Box>
                </Flex>
            </Flex>
        </Flex>
    )
}

export default Footer
