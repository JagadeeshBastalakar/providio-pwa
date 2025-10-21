import React, {Fragment} from 'react'
import PropTypes from 'prop-types'
import {
    Stack,
    Text,
    useMultiStyleConfig
} from '@salesforce/retail-react-app/app/components/shared/ui'
import RecentSearches from '@salesforce/retail-react-app/app/components/search/partials/recent-searches'
import {FormattedMessage} from 'react-intl'

import Suggestions from './suggestions'

const SearchSuggestions = ({
    recentSearches,
    searchSuggestions,
    closeAndNavigate,
    noResultObject
}) => {
    const styles = useMultiStyleConfig('Suggestions')

    const hasSuggestions =
        searchSuggestions?.categorySuggestions?.length ||
        searchSuggestions?.productSuggestions?.length ||
        searchSuggestions?.popularSuggestions?.length

    return (
        <Stack padding={4} spacing={0} pt="0.5em">
            {hasSuggestions ? (
                <Fragment>
                    <Suggestions
                        closeAndNavigate={closeAndNavigate}
                        suggestions={searchSuggestions}
                    />
                </Fragment>
            ) : noResultObject?.showNoResultMessage ? (
                <Text {...styles.textStyle}>
                    <FormattedMessage
                        defaultMessage="No results found for {searchQuery}. Please try another search."
                        id="search_suggestions.no_result"
                        values={{searchQuery: noResultObject?.searchQuery || ''}}
                    />
                </Text>
            ) : (
                <RecentSearches
                    recentSearches={recentSearches}
                    closeAndNavigate={closeAndNavigate}
                />
            )}
        </Stack>
    )
}

SearchSuggestions.propTypes = {
    recentSearches: PropTypes.array,
    searchSuggestions: PropTypes.object,
    closeAndNavigate: PropTypes.func,
    noResultObject: PropTypes.object
}

export default SearchSuggestions
