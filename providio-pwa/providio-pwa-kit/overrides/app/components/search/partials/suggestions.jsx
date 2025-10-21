import React from 'react'
import PropTypes from 'prop-types'
import {FormattedMessage} from 'react-intl'
import {
    Text,
    Link,
    Box,
    Image,
    Flex,
    Grid,
    GridItem,
    useBreakpointValue,
    useMultiStyleConfig
} from '@salesforce/retail-react-app/app/components/shared/ui'
import DisplayPrice from '../../display-price'

const Suggestions = ({suggestions, closeAndNavigate}) => {
    const isMobile = useBreakpointValue({base: true, md: false})
    const styles = useMultiStyleConfig('Suggestions')

    if (!suggestions) {
        return null
    }

    return (
        <Flex
            alignItems="flex-start"
            direction={isMobile ? 'column-reverse' : ''}
            gap={{base: '1em', sm: '5.5em'}}
        >
            <Flex gap="0.5em" direction={'column'} maxW={isMobile ? '' : '50%'}>
                <Box>
                    {suggestions?.categorySuggestions?.length > 0 && (
                        <>
                            <Text {...styles.textStyle}>
                                <FormattedMessage
                                    defaultMessage="CATEGORIES"
                                    id="search_suggestions.categories"
                                />
                            </Text>
                            {suggestions.categorySuggestions.map((suggestion, idx) => (
                                <Link
                                    as="button"
                                    onMouseDown={() => closeAndNavigate(suggestion.link)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault()
                                            closeAndNavigate(suggestion.link)
                                        }
                                    }}
                                    display="flex"
                                    width="100%"
                                    alignItems="center"
                                    fontSize={'md'}
                                    key={idx}
                                    marginTop={0}
                                    variant="menu-link"
                                    tabIndex={0}
                                    textAlign="left"
                                    p={2}
                                    _hover={{bg: 'gray.50'}}
                                >
                                    <Text
                                        color="primaryColor"
                                        fontWeight="400"
                                        whiteSpace="nowrap"
                                        overflow="hidden"
                                        textOverflow="ellipsis"
                                        dangerouslySetInnerHTML={{
                                            __html:
                                                suggestion.name +
                                                ' in ' +
                                                suggestion.parentCategoryName
                                        }}
                                    />
                                </Link>
                            ))}
                        </>
                    )}
                </Box>

                <Box>
                    {suggestions?.popularSuggestions?.length > 0 && (
                        <>
                            <Text {...styles.textStyle}>
                                <FormattedMessage
                                    defaultMessage="POPULAR SEARCHES"
                                    id="search_suggestions.popular"
                                />
                            </Text>
                            {suggestions.popularSuggestions.map((suggestion, idx) => (
                                <Link
                                    as="button"
                                    onMouseDown={() => closeAndNavigate(suggestion.link)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault()
                                            closeAndNavigate(suggestion.link)
                                        }
                                    }}
                                    display="flex"
                                    width="100%"
                                    alignItems="center"
                                    fontSize={'md'}
                                    key={idx}
                                    marginTop={0}
                                    variant="menu-link"
                                    tabIndex={0}
                                    textAlign="left"
                                    p={2}
                                    _hover={{bg: 'gray.50'}}
                                >
                                    <Text
                                        color="primaryColor"
                                        fontWeight="400"
                                        whiteSpace="nowrap"
                                        overflow="hidden"
                                        textOverflow="ellipsis"
                                        dangerouslySetInnerHTML={{
                                            __html: suggestion.value
                                        }}
                                    />
                                </Link>
                            ))}
                        </>
                    )}
                </Box>
            </Flex>
            <Box>
                {suggestions?.productSuggestions?.length > 0 && (
                    <>
                        <Text {...styles.textStyle}>
                            <FormattedMessage
                                defaultMessage="PRODUCT SUGGESTIONS"
                                id="search_suggestions.products"
                            />
                        </Text>

                        {suggestions.productSuggestions.map((suggestion, idx) => (
                            <Grid
                                templateRows="repeat(2, 1fr)"
                                templateColumns="80px 1fr"
                                gap={3}
                                p={2}
                                _hover={{bg: 'gray.50'}}
                                alignItems="center"
                                key={idx}
                            >
                                <GridItem rowSpan={2} colSpan={1} w="5rem">
                                    <Link
                                        as="button"
                                        onMouseDown={() => closeAndNavigate(suggestion.link)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault()
                                                closeAndNavigate(suggestion.link)
                                            }
                                        }}
                                        p={0}
                                        fontSize={'md'}
                                        marginTop={0}
                                        variant="menu-link"
                                        color="primaryColor"
                                        key={idx}
                                        tabIndex={0}
                                    >
                                        <Image
                                            src={suggestion.image.link}
                                            alt={suggestion.image.alt}
                                            width="100%"
                                            height="auto"
                                        />
                                    </Link>
                                </GridItem>
                                <GridItem colSpan={2} height={'25px'} pt={'-10px'}>
                                    <Link
                                        as="button"
                                        onMouseDown={() => closeAndNavigate(suggestion.link)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault()
                                                closeAndNavigate(suggestion.link)
                                            }
                                        }}
                                        fontSize={'md'}
                                        marginTop={0}
                                        variant="menu-link"
                                        tabIndex={0}
                                        textAlign="left"
                                        p={0}
                                    >
                                        <Text
                                            color="primaryColor"
                                            fontWeight="400"
                                            whiteSpace="nowrap"
                                            overflow="hidden"
                                            textOverflow="ellipsis"
                                            dangerouslySetInnerHTML={{
                                                __html: suggestion.name
                                            }}
                                        />
                                    </Link>
                                </GridItem>
                                <GridItem colSpan={2} height={'25px'}>
                                    <Text color="black" fontWeight="400" marginLeft={'-8px'}>
                                        <DisplayPrice
                                            priceData={{currentPrice: suggestion.price}}
                                            currency={suggestion.currency}
                                        />
                                    </Text>
                                </GridItem>
                            </Grid>
                        ))}
                    </>
                )}
            </Box>
        </Flex>
    )
}

Suggestions.propTypes = {
    suggestions: PropTypes.object,
    closeAndNavigate: PropTypes.func
}

export default Suggestions
