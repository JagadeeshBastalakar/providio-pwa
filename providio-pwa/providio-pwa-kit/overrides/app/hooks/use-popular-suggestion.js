import {useQuery} from '@tanstack/react-query'
import logger from '@salesforce/retail-react-app/app/utils/logger-instance'
import useMultiSite from '@salesforce/retail-react-app/app/hooks/use-multi-site'

/**
 * Function to build custom query params
 * @param {Object} parameters
 * return {Array} result
 */
function buildCustomQueryParams(parameters) {
    let result = []
    for (let key in parameters) {
        if (key !== undefined && parameters[key].length > 0) {
            result.push('c_' + key + '=' + parameters[key])
        }
    }
    return result
}

/**
 * Async function to fetch suggestions
 */
const fetchSuggestions = async (locale, parameters) => {
    let customQueryParams = buildCustomQueryParams(parameters)
    let appendQueryParams = customQueryParams.length > 0 ? customQueryParams.join('&') : ''

    // Build custom query parameters
    const queryParams = new URLSearchParams({
        locale: locale?.id || locale?.locale || locale?.default,
        queryParams: appendQueryParams
    }).toString()

    const response = await fetch(`/popular-suggestions?${queryParams}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json'
        }
    })
    const data = await response.json()
    if (data?.error) {
        logger.log('Error while fetching popular suggestions:', data.error)
        throw new Error(data.error)
    }

    return data
}

/**
 * Get Popular Suggestions with useQuery
 */
export const usePopularSuggestions = (params, obj) => {
    const {locale} = useMultiSite()

    const parameters = params.parameters
    const isEnabled = obj.enabled

    const {data: suggestions, isLoading} = useQuery(
        ['popularSuggestions', parameters.q],
        () => fetchSuggestions(locale, parameters),
        {
            enabled: isEnabled
        }
    )
    if (!isLoading) {
        return suggestions
    }
}
