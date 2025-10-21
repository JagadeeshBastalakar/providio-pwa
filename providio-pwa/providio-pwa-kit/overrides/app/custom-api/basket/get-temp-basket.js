import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'
import {getConfig} from '@salesforce/pwa-kit-runtime/utils/ssr-config'

/**
 * It is used to create and return temparory basket
 */
export const getTempBasket = async (token, varaintId, quantity, currency = '') => {
    const {app} = getConfig()
    const {organizationId, siteId} = app.commerceAPI.parameters
    try {
        const apiUrl = `${getAppOrigin()}/mobify/proxy/api/checkout/shopper-baskets/v2/organizations/${organizationId}/baskets?siteId=${siteId}&temporary=true`
        const tempBasket = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                currency: currency,
                productItems: [
                    {
                        productId: varaintId,
                        quantity: quantity
                    }
                ]
            })
        }).then((res) => {
            return res.json()
        })

        return tempBasket
    } catch (error) {
        console.log('getTempBasket: exception occured', error.message)
        return null
    }
}
