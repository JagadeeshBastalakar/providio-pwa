import React, {useEffect, useState, forwardRef} from 'react'
import PropTypes from 'prop-types'
import {FormattedMessage} from 'react-intl'

// Hooks
import {useSearchParams} from '@salesforce/retail-react-app/app/hooks'
import useNavigation from '@salesforce/retail-react-app/app/hooks/use-navigation'
// Components
import {Button, Box} from '@salesforce/retail-react-app/app/components/shared/ui'

// Constants
import {DEFAULT_SEARCH_PARAMS} from '../../../constants'

const LoadMore = forwardRef(function LoadMore(props, ref) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [searchParams, {stringify: stringifySearchParams}] = useSearchParams()
    const {searchParamsCopy, params, isSearch, setLoadMoreData, productSearchResult} = props
    const [hideLoadMore, SetHideLoadMore] = useState(false)

    const navigate = useNavigation()
    const handleGetMore = () => {
        const loadMoreObj = {}

        searchParamsCopy.offset = searchParamsCopy.limit
        const limit = searchParamsCopy.limit + DEFAULT_SEARCH_PARAMS.limit
        searchParamsCopy.limit = limit
        const newPath = isSearch
            ? `/search?${stringifySearchParams(searchParamsCopy)}`
            : `/category/${params.categoryId}?${stringifySearchParams(searchParamsCopy)}`

        loadMoreObj.customLimit = limit
        loadMoreObj.isLoadMore = true
        setLoadMoreData(loadMoreObj)
        navigate(newPath)
    }

    useEffect(() => {
        if (productSearchResult?.total <= searchParamsCopy?.limit) {
            SetHideLoadMore(true)
        } else {
            SetHideLoadMore(false)
        }
    }, [productSearchResult])

    return (
        <Box ref={ref}>
            {!hideLoadMore ? (
                <Button onClick={handleGetMore} variant="primary" px={10} borderRadius={'3rem'}>
                    <FormattedMessage
                        defaultMessage="Load More"
                        id="product_list.button.get_more"
                    />
                </Button>
            ) : (
                <></>
            )}
        </Box>
    )
})

LoadMore.displayName = 'LoadMore'

LoadMore.propTypes = {
    searchParamsCopy: PropTypes.object,
    params: PropTypes.object,
    isSearch: PropTypes.bool,
    setLoadMoreData: PropTypes.func,
    productSearchResult: PropTypes.object
}

export default LoadMore
