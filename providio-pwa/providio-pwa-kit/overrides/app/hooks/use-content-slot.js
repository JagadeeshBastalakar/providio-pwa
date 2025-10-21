import {useQuery} from '@tanstack/react-query'
import logger from '@salesforce/retail-react-app/app/utils/logger-instance'
import {buildQueryParams} from '../utils/custom-utils'

export const fetchContentSlot = async (params) => {
    const customQueryParams = buildQueryParams(params)
    const appendQueryParams = customQueryParams.length > 0 ? customQueryParams.join('/') : ''

    // Build custom query parameters
    const queryParams = `params=${appendQueryParams}`

    const response = await fetch(`/fetch-content-slot?${queryParams}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json'
        }
    })

    const data = await response.json()
    if (data?.error) {
        logger.log('Error while fetching Content Slot:', data?.error)
        return null
    } else {
        return data.data.slot_configurations
    }
}

/**
 * Get Content Slots with useQuery
 */
export const useContentSlots = (params) => {
    const {data: contentslots, isLoading} = useQuery(
        ['popularSuggestions', params],
        () => fetchContentSlot(params),
        {
            enabled: !!params, // Fetch only if params are available
            retry: false // Disable retry
        }
    )
    if (!isLoading) {
        return contentslots
    }
}
