import React from 'react'
import {useState, useEffect} from 'react'
import PropTypes from 'prop-types'
import Link from '@salesforce/retail-react-app/app/components/link'
import {
    Box,
    Flex,
    Accordion,
    AccordionItem,
    AccordionButton,
    AccordionPanel,
    AccordionIcon,
    useMultiStyleConfig
} from '@salesforce/retail-react-app/app/components/shared/ui'
import {useContentAsset} from '../../hooks/use-content-asset'
import {HideOnDesktop, HideOnMobile} from '@salesforce/retail-react-app/app/components/responsive'

const FormatedContentAsset = (props) => {
    const {id, locale, content: directContent} = props

    const fetchedContent = useContentAsset(id ? [id] : [], locale)

    const htmlContent = directContent || fetchedContent

    const [jsonData, setJsonData] = useState(null)

    useEffect(() => {
        if (htmlContent) {
            const parser = new DOMParser()
            const doc = parser.parseFromString(htmlContent, 'text/html')

            const mainHeading = doc.querySelector('h4.text-uppercase')?.innerText || ''
            const menuLists = doc.querySelectorAll('.menu-list')
            const copyrightElement = doc.querySelector('.copyright')

            const categories = Array.from(menuLists).map((item) => {
                const headingElement = item.querySelector('p.heading')
                const heading = headingElement?.innerText || ''

                const category = Array.from(item.querySelectorAll('a')).map((link) => ({
                    subCategory: link.innerText,
                    link: link.getAttribute('href')
                }))

                return {heading, category}
            })

            let copyright = {
                text: '',
                links: []
            }

            if (copyrightElement) {
                const paragraph = copyrightElement.querySelector('p')
                const spans = copyrightElement.querySelectorAll('span a')

                copyright.text = paragraph?.innerText || ''
                copyright.links = Array.from(spans).map((a) => ({
                    label: a.innerText,
                    href: a.getAttribute('href')
                }))
            }

            setJsonData({mainHeading, categories, copyright})
        }
    }, [htmlContent])

    const styles = useMultiStyleConfig('FormatedContentAsset')

    if (!jsonData) return null

    return (
        <>
            <HideOnMobile>
                <Box className={'content-asset'}>
                    {jsonData && jsonData.categories && jsonData.categories.length > 0 && (
                        <Flex direction={'column'} justifyContent={'space-between'}>
                            {/* Heading box */}
                            <Box
                                className={'content-asset-header-heading'}
                                {...styles.footerHeading}
                            >
                                {jsonData.mainHeading}
                            </Box>

                            <Flex
                                flexDirection="row"
                                justifyContent="space-between"
                                gap="5rem"
                                {...styles.contentAssetContent}
                            >
                                {jsonData.categories.map((section, index) => (
                                    <Box key={index} minW="150px" flex="1">
                                        <Box mb={2} {...styles.contentAssetHeading}>
                                            {section.heading}
                                        </Box>
                                        {section.category.map((item, idx) => (
                                            <Box key={idx}>
                                                <Link to={item.link}>{item.subCategory}</Link>
                                            </Box>
                                        ))}
                                    </Box>
                                ))}
                            </Flex>
                            {jsonData?.copyright?.text && (
                                <Box mt={8}>
                                    <Box fontSize="sm" mb={2}>
                                        {jsonData.copyright.text}
                                    </Box>
                                    <Box fontSize="sm">
                                        {jsonData.copyright.links.map((link, index) => (
                                            <React.Fragment key={index}>
                                                <Link to={link.href}>{link.label}</Link>
                                                {index < jsonData.copyright.links.length - 1 &&
                                                    ' | '}
                                            </React.Fragment>
                                        ))}
                                    </Box>
                                </Box>
                            )}
                        </Flex>
                    )}
                </Box>
            </HideOnMobile>
            <HideOnDesktop>
                <Box as="h2" className={'content-asset-header-heading'} {...styles.footerHeading}>
                    {jsonData.mainHeading}
                </Box>
                <Accordion allowToggle padding="20px">
                    {jsonData?.categories?.map((section, index) => (
                        <AccordionItem key={index} {...styles.accordionItem}>
                            <AccordionButton
                                {...styles.accordionButton}
                                aria-label="Expand section"
                            >
                                <Box as="span" flex="1" {...styles.contentAssetHeading}>
                                    {section.heading}
                                </Box>
                                <AccordionIcon />
                            </AccordionButton>
                            <AccordionPanel flexDirection="column" {...styles.contentAssetContent}>
                                {section.category.map((item, idx) => (
                                    <Box key={idx}>
                                        <Link to={item.link}>{item.subCategory}</Link>
                                    </Box>
                                ))}
                            </AccordionPanel>
                        </AccordionItem>
                    ))}
                </Accordion>
                {jsonData?.copyright?.text && (
                    <Box mt={8} px={4}>
                        <Box fontSize="sm" mb={2}>
                            {jsonData.copyright.text}
                        </Box>
                        <Box fontSize="sm">
                            {jsonData.copyright.links.map((link, index) => (
                                <React.Fragment key={index}>
                                    <Link to={link.href}>{link.label}</Link>
                                    {index < jsonData.copyright.links.length - 1 && ' | '}
                                </React.Fragment>
                            ))}
                        </Box>
                    </Box>
                )}
            </HideOnDesktop>
        </>
    )
}
FormatedContentAsset.propTypes = {
    id: PropTypes.string,
    locale: PropTypes.string,
    content: PropTypes.string
}
export default FormatedContentAsset
