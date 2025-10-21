import {useEffect, useState} from 'react'
import {useProductSearch} from '@salesforce/commerce-sdk-react'

const AppendTiles = (props) => {
    const {searchParams, offSetValue, setOffSetValue, setTiles, setIsLoadMoreVisible} = props
    const [isSearchTriggered, setIsSearchTriggered] = useState(false)
    const updatedSearchParams = {
        ...searchParams,
        offset: offSetValue
    }

    const {
        isLoading,
        isRefetching,
        data: productSearchResult
    } = useProductSearch(
        {
            parameters: {
                ...updatedSearchParams,
                perPricebook: true,
                allVariationProperties: true,
                allImages: true,
                expand: ['promotions', 'variations', 'prices', 'images', 'custom_properties'],
                refine: updatedSearchParams._refine
            }
        },
        {
            keepPreviousData: true,
            enabled: isSearchTriggered
        }
    )

    // useEffect to trigger the API call only once
    useEffect(() => {
        if (!isSearchTriggered) {
            setIsSearchTriggered(true)
            setOffSetValue(updatedSearchParams.offset + searchParams.limit)
        }
    }, [isSearchTriggered])

    useEffect(() => {
        if (productSearchResult) {
            const remainingProductsCount = productSearchResult?.total - productSearchResult?.offset
            if (!isLoading && !isRefetching && productSearchResult?.hits?.length > 0) {
                setTiles((prevData) => [...prevData, ...productSearchResult.hits])
            }
            if (
                remainingProductsCount <= productSearchResult.limit ||
                remainingProductsCount <= 0
            ) {
                setIsLoadMoreVisible(false)
            }
        }
    }, [productSearchResult?.hits])
}

export default AppendTiles
