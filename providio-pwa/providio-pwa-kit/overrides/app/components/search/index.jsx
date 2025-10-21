/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React, {useEffect, useMemo, useRef, useState} from 'react'
import {useSearchSuggestions, useProductSearch} from '@salesforce/commerce-sdk-react'
import {usePopularSuggestions} from '../../hooks/use-popular-suggestion'
import {
    Input,
    InputGroup,
    InputLeftElement,
    InputRightElement,
    IconButton,
    Popover,
    PopoverTrigger,
    PopoverContent,
    Box,
    Flex,
    HStack,
    useBreakpointValue
} from '@salesforce/retail-react-app/app/components/shared/ui'
import SearchSuggestions from './partials/search-suggestions'
import {SearchIcon, CloseIcon} from '../icons'
import {
    capitalize,
    boldString,
    getSessionJSONItem,
    setSessionJSONItem
} from '@salesforce/retail-react-app/app/utils/utils'
import useNavigation from '@salesforce/retail-react-app/app/hooks/use-navigation'
import {HideOnDesktop, HideOnMobile} from '@salesforce/retail-react-app/app/components/responsive'
import debounce from 'lodash/debounce'
import {
    RECENT_SEARCH_KEY,
    RECENT_SEARCH_LIMIT,
    RECENT_SEARCH_MIN_LENGTH
} from '@salesforce/retail-react-app/app/constants'
import {
    productUrlBuilder,
    searchUrlBuilder,
    categoryUrlBuilder
} from '@salesforce/retail-react-app/app/utils/url'

const formatSuggestions = (searchSuggestions, input) => {
    return {
        categorySuggestions: searchSuggestions?.categorySuggestions?.categories?.map(
            (suggestion) => {
                return {
                    type: 'category',
                    id: suggestion.id,
                    link: categoryUrlBuilder({id: suggestion.id}),
                    name: boldString(suggestion.name, capitalize(input)),
                    parentCategoryName: suggestion.parentCategoryName
                }
            }
        ),
        productSuggestions: searchSuggestions?.hits?.map((product) => {
            return {
                type: 'product',
                currency: product.currency,
                price: product.price,
                productId: product.productId,
                name: boldString(product.productName, capitalize(input)),
                link: productUrlBuilder({id: product.productId}),
                image: product.image
            }
        }),
        popularSuggestions: searchSuggestions?.popularPhrases?.map((phrase) => {
            return {
                link: phrase.url,
                value: phrase.value
            }
        })
    }
}

/**
 * The SearchInput component is a stylized
 * text input made specifically for use in
 * the application header.
 * @param  {object} props
 * @param  {object} ref reference to the input element
 * @return  {React.ReactElement} - SearchInput component
 */
const Search = (props) => {
    const suggestionBoxRef = useRef(null)
    const clearButtonRef = useRef()
    const mobileSearchSuggestionsRef = useRef(null)
    const [inputValue, setInputValue] = useState('')
    const [isOpen, setIsOpen] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const navigate = useNavigation()
    const isEnabled = searchQuery?.length >= RECENT_SEARCH_MIN_LENGTH
    const searchSuggestion = useSearchSuggestions(
        {
            parameters: {
                q: searchQuery,
                limit: 3
            }
        },
        {
            enabled: isEnabled
        }
    )

    const productSearch = useProductSearch(
        {
            parameters: {
                q: searchQuery,
                limit: 3
            }
        },
        {
            enabled: isEnabled
        }
    )

    const popularSuggestions = usePopularSuggestions(
        {
            parameters: {
                q: searchQuery,
                limit: 3
            }
        },
        {
            enabled: isEnabled
        }
    )

    const searchInputRef = useRef()
    const recentSearches = getSessionJSONItem(RECENT_SEARCH_KEY)
    const hits = productSearch?.data?.hits
    const categorySuggestions = searchSuggestion?.data?.categorySuggestions
    const popularPhrases = popularSuggestions?.data?.phrases
    const suggestions = {hits, categorySuggestions, popularPhrases}
    const searchSuggestions = useMemo(
        () => formatSuggestions(suggestions, searchInputRef?.current?.value),
        [searchSuggestion.data, productSearch.data, popularPhrases]
    )

    const [noResult, setNoResult] = useState({})
    useEffect(() => {
        if (searchQuery?.length >= RECENT_SEARCH_MIN_LENGTH && searchSuggestions) {
            setNoResult({searchQuery: searchQuery, showNoResultMessage: true})
        }
    }, [categorySuggestions?.categories, hits, popularPhrases, searchQuery])

    // check if popover should open if we have suggestions
    useEffect(() => {
        shouldOpenPopover()
    }, [searchQuery, searchSuggestion.data, productSearch.data, popularPhrases])

    const searchSuggestionsAvailable =
        searchSuggestions &&
        (searchSuggestions?.categorySuggestions?.length ||
            searchSuggestions?.productSuggestions?.length ||
            searchSuggestions?.popularSuggestions?.length)

    const saveRecentSearch = (searchText) => {
        // Get recent searches or an empty array if undefined.
        let searches = getSessionJSONItem(RECENT_SEARCH_KEY) || []

        // Check if term is already in the saved searches
        searches = searches.filter((savedSearchTerm) => {
            return searchText.toLowerCase() !== savedSearchTerm.toLowerCase()
        })

        // Create a new array consisting of the search text and up to 4 other resent searches.
        // I'm assuming the order is newest to oldest.
        searches = [searchText, ...searches].slice(0, RECENT_SEARCH_LIMIT)

        // Replace the save resent search with the updated value.
        setSessionJSONItem(RECENT_SEARCH_KEY, searches)
    }

    const debouncedSearch = debounce((input) => {
        debouncedSearch.cancel()
        setSearchQuery(input)
    }, 300)

    const onSearchChange = async (e) => {
        const input = e.target.value
        if (input.length >= RECENT_SEARCH_MIN_LENGTH) {
            debouncedSearch(input)
        } else {
            setSearchQuery('')
        }
    }

    const clearInput = () => {
        if (searchInputRef.current) {
            searchInputRef.current.value = ''
            searchInputRef.current.blur()
        }
        setSearchQuery('')
        setIsOpen(false)
        setInputValue('')
    }

    const onSubmitSearch = (e) => {
        e.preventDefault()
        // Avoid blank spaces to be searched
        let searchText = searchInputRef.current.value.trim()
        // Avoid empty string searches
        if (searchText.length < 1) {
            return
        }
        saveRecentSearch(searchText)
        clearInput()
        navigate(searchUrlBuilder(searchText))
    }

    const closeAndNavigate = (link) => {
        if (!link) {
            clearInput()
            setIsOpen(false)
        } else {
            clearInput()
            setIsOpen(false)
            navigate(link)
        }
    }

    const shouldOpenPopover = () => {
        // As per design we only want to show the popover if the input is focused and we have recent searches saved
        // or we have search suggestions available and have inputed some text (empty text in this scenario should show recent searches)
        if (
            (document.activeElement.id === 'search-input' && recentSearches?.length > 0) ||
            (searchSuggestionsAvailable && searchInputRef.current.value.length > 0) ||
            (!searchSuggestionsAvailable &&
                searchInputRef.current.value.length >= RECENT_SEARCH_MIN_LENGTH)
        ) {
            setIsOpen(true)
        } else {
            setIsOpen(false)
        }
    }

    const onSearchInputChange = (e) => {
        const value = e.target.value
        setInputValue(value)
        onSearchChange(e)
        shouldOpenPopover()
    }
    const isMobile = useBreakpointValue({base: true, md: false, lg: false}) // Adjust breakpoint as needed
    const handleKeyDown = (event) => {
        if (event.key === 'Tab') {
            const hasSuggestions = isMobile
                ? mobileSearchSuggestionsRef.current !== null
                : suggestionBoxRef.current !== null
            const hasClearButton = inputValue.length > 0

            if (!hasSuggestions && !hasClearButton) {
                return
            }

            if (event.shiftKey) {
                // Handle Shift+Tab (backward navigation)
                if (
                    document.activeElement ===
                    (isMobile ? mobileSearchSuggestionsRef.current : suggestionBoxRef.current)
                ) {
                    event.preventDefault()
                    clearButtonRef.current?.focus()
                } else if (document.activeElement === clearButtonRef.current) {
                    event.preventDefault()
                    searchInputRef.current?.focus()
                }
            } else {
                // Handle Tab (forward navigation)
                if (document.activeElement === searchInputRef.current) {
                    event.preventDefault()
                    if (hasClearButton) {
                        clearButtonRef.current?.focus()
                    } else if (hasSuggestions) {
                        ;(isMobile
                            ? mobileSearchSuggestionsRef.current
                            : suggestionBoxRef.current
                        )?.focus()
                    }
                } else if (document.activeElement === clearButtonRef.current && hasSuggestions) {
                    event.preventDefault()
                    ;(isMobile
                        ? mobileSearchSuggestionsRef.current
                        : suggestionBoxRef.current
                    )?.focus()
                } else if (
                    document.activeElement ===
                    (isMobile ? mobileSearchSuggestionsRef.current : suggestionBoxRef.current)
                ) {
                    setIsOpen(false)
                }
            }
        }
    }

    return (
        <Box>
            <Popover isOpen={isOpen} isLazy initialFocusRef={searchInputRef}>
                <PopoverTrigger>
                    <form onSubmit={onSubmitSearch}>
                        <HStack>
                            <InputGroup>
                                <InputLeftElement pointerEvents="none">
                                    <SearchIcon className="color-black" />
                                </InputLeftElement>
                                <Input
                                    autoComplete="off"
                                    id="search-input"
                                    onChange={(e) => onSearchInputChange(e)}
                                    onKeyDown={handleKeyDown}
                                    onFocus={() => shouldOpenPopover()}
                                    onBlur={(e) => {
                                        if (
                                            suggestionBoxRef.current?.contains(e.relatedTarget) ||
                                            mobileSearchSuggestionsRef.current?.contains(
                                                e.relatedTarget
                                            ) ||
                                            clearButtonRef.current?.contains(e.relatedTarget)
                                        ) {
                                            return // Keep popover open while navigating
                                        }
                                        setIsOpen(false)
                                    }}
                                    ref={searchInputRef}
                                    {...props}
                                    variant="filled"
                                    className="text-color-invert"
                                    _focusVisible={{
                                        bg: 'inputFocusBgColor'
                                    }}
                                />
                                {inputValue && (
                                    <InputRightElement>
                                        <IconButton
                                            ref={clearButtonRef}
                                            aria-label="Clear search"
                                            icon={<CloseIcon />}
                                            size="sm"
                                            variant="ghost"
                                            onKeyDown={handleKeyDown}
                                            onClick={clearInput}
                                            tabIndex={0}
                                            _focus={{
                                                boxShadow: 'outline',
                                                borderColor: 'blue.500'
                                            }}
                                        />
                                    </InputRightElement>
                                )}
                            </InputGroup>
                        </HStack>
                    </form>
                </PopoverTrigger>
                <HideOnMobile>
                    {((searchSuggestion.isFetched && searchSuggestion.isSuccess) ||
                        (productSearch.isFetched && productSearch.isSuccess)) && (
                        <PopoverContent
                            data-testid="sf-suggestion-popover"
                            w="34rem"
                            left="-2rem"
                            overflowY="auto"
                            maxH="23em"
                            minWidth="95%"
                            border="1px solid"
                            css={{'&::-webkit-scrollbar': {display: 'none'}}}
                        >
                            <Box
                                ref={suggestionBoxRef}
                                tabIndex={0}
                                role="region"
                                focusable={true}
                                aria-label="Search suggestions in header"
                                onBlur={(e) => {
                                    if (
                                        searchInputRef.current?.contains(e.relatedTarget) ||
                                        clearButtonRef.current?.contains(e.relatedTarget) ||
                                        suggestionBoxRef.current?.contains(e.relatedTarget) ||
                                        mobileSearchSuggestionsRef.current?.contains(
                                            e.relatedTarget
                                        )
                                    ) {
                                        return // Keep popover open while navigating
                                    }
                                    setIsOpen(false)
                                }}
                            >
                                <SearchSuggestions
                                    closeAndNavigate={closeAndNavigate}
                                    recentSearches={recentSearches}
                                    searchSuggestions={searchSuggestions}
                                    noResultObject={noResult}
                                />
                            </Box>
                        </PopoverContent>
                    )}
                </HideOnMobile>
            </Popover>
            <HideOnDesktop>
                <Box overflowY="auto" maxH="23em" position="absolute" right={0} width={'100%'}>
                    <Flex
                        display={isOpen || searchInputRef?.value?.length > 0 ? 'block' : 'none'}
                        background="white"
                        css={{'&::-webkit-scrollbar': {display: 'none'}}}
                    >
                        {((searchSuggestion.isSuccess && searchSuggestion.isFetched) ||
                            (productSearch.isFetched && productSearch.isSuccess)) && (
                            <Box
                                ref={mobileSearchSuggestionsRef}
                                tabIndex={0}
                                role="region"
                                focusable={true}
                                aria-label="Search suggestions in header"
                                onBlur={(e) => {
                                    if (
                                        searchInputRef.current?.contains(e.relatedTarget) ||
                                        clearButtonRef.current?.contains(e.relatedTarget) ||
                                        suggestionBoxRef.current?.contains(e.relatedTarget) ||
                                        mobileSearchSuggestionsRef.current?.contains(
                                            e.relatedTarget
                                        )
                                    ) {
                                        return // Keep popover open while navigating
                                    }
                                    setIsOpen(false)
                                }}
                            >
                                <SearchSuggestions
                                    closeAndNavigate={closeAndNavigate}
                                    recentSearches={recentSearches}
                                    searchSuggestions={searchSuggestions}
                                    noResultObject={noResult}
                                />
                            </Box>
                        )}
                    </Flex>
                </Box>
            </HideOnDesktop>
        </Box>
    )
}

Search.displayName = 'SearchInput'

export default Search
