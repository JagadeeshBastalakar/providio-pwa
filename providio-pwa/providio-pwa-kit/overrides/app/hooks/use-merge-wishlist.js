import {useEffect} from 'react'
import {useAccessToken} from '@salesforce/commerce-sdk-react'
import {useHistory, useLocation} from 'react-router-dom'
import useMultiSite from '@salesforce/retail-react-app/app/hooks/use-multi-site'
import logger from '@salesforce/retail-react-app/app/utils/logger-instance'
import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'
import {useWishList} from '@salesforce/retail-react-app/app/hooks/use-wish-list'

const onClient = typeof window !== 'undefined'
export const useMergeWishList = (trigger) => {
    const history = useHistory()
    const location = useLocation()
    const {locale} = useMultiSite()
    const {getTokenWhenReady} = useAccessToken()
    const {refetch} = useWishList()

    useEffect(() => {
        const mergeWishlist = async () => {
            try {
                if (!onClient || !window.localStorage) return

                const guestWishlist = localStorage.getItem('guestWishlistProducts')
                if (!guestWishlist) return

                const guestWishlistProducts = JSON.parse(guestWishlist)
                localStorage.removeItem('guestWishlistProducts')

                if (!guestWishlistProducts?.length) return

                const wishlistMap = guestWishlistProducts.reduce((map, item) => {
                    if (!map.has(item.productId)) {
                        map.set(item.productId, item.quantity)
                    }
                    return map
                }, new Map())

                const token = await getTokenWhenReady()
                const localeValue = locale?.id || locale?.locale || locale?.default

                const params = new URLSearchParams({
                    c_wishlist: JSON.stringify(Object.fromEntries(wishlistMap)),
                    siteId: process.env.COMMERCE_API_SITE_ID,
                    locale: localeValue,
                    token
                })

                const response = await fetch(`${getAppOrigin()}/merge-wishlist`, {
                    method: 'POST',
                    headers: {'Content-Type': 'application/x-www-form-urlencoded'},
                    body: params.toString()
                })

                const data = await response.json()

                if (!response.ok || data?.error) {
                    logger.error(
                        'Error while merging wishlist:',
                        data?.error || response.statusText
                    )
                    return
                }

                logger.log('Successfully merged wishlist:', data)

                if (location.pathname.includes('/guest/wishlist')) {
                    history.push(location.pathname.replace('/guest/', '/account/'))
                }
                await refetch()
            } catch (error) {
                logger.error('Error while merging wishlist:', error.message)
            }
        }

        if (trigger > 0) {
            mergeWishlist()
        }
    }, [trigger])
}
