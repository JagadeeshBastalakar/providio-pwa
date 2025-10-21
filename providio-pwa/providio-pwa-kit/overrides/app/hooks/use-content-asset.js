import {useQuery} from '@tanstack/react-query'
import {useAccessToken} from '@salesforce/commerce-sdk-react'
import logger from '@salesforce/retail-react-app/app/utils/logger-instance'
import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

const fetchContentAsset = async (getTokenWhenReady, params) => {
    try {
        const token = await getTokenWhenReady()
        const queryparams = new URLSearchParams({...params, token}).toString()

        const response = await fetch(`${getAppOrigin()}/fetch-content-asset?${queryparams}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        })

        const result = await response.json()

        if (result?.error) {
            logger.log('Error while getting content asset:', result.error)
            throw new Error(result.error)
        }

        return result?.content || {}
    } catch (err) {
        logger.error('useContentAsset hook error:', err.message)
        throw err
    }
}

/**
 * Get Content Aset with useQuery
 */
export const useContentAsset = (ids = [], locale) => {
    const validContentAssetIds = ids.filter((id) => typeof id === 'string' && id.trim() !== '')
    const {getTokenWhenReady} = useAccessToken()

    const {data} = useQuery({
        queryKey: ['contentAssets', validContentAssetIds, locale],
        queryFn: () =>
            fetchContentAsset(getTokenWhenReady, {
                ids: validContentAssetIds.join(','),
                locale
            }),
        enabled: validContentAssetIds.length > 0
    })

    return data
}
