import logger from '@salesforce/retail-react-app/app/utils/logger-instance'

/**
 * Async function to fetch custom objects using React Query.
 * @param {Object} params - Parameters for fetching the custom object.
 * @returns {Object} - The result of the query containing `data`, `error`, `isLoading`, etc.
 */
export const fetchCustomObject = async (params) => {
    const response = await fetch(`/fetch-custom-objects`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(params)
    })

    const data = await response.json()
    if (data?.error) {
        logger.log('Error while fetching custom objects:', data?.error)
        throw new Error(data?.error)
    } else {
        return data.data
    }
}

export const useCustomObject = async (params) => {
    try {
        const data = await fetchCustomObject(params)
        return data
    } catch (error) {
        logger.log('Error in useCustomObject:', error)
        throw error
    }
}
