import {useQuery} from '@tanstack/react-query'
import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'
import {getConfig} from '@salesforce/pwa-kit-runtime/utils/ssr-config'
import {useCurrency} from '@salesforce/retail-react-app/app/hooks'

const getTempBasket = async (getTokenWhenReady, variant, quantity, currency) => {
    const {app} = getConfig()
    const {organizationId, siteId} = app.commerceAPI.parameters
    const token = await getTokenWhenReady()
    if (!token) {
        console.log('Token is not generated to create temp basket')
        return null
    }

    const apiUrl = `${getAppOrigin()}/mobify/proxy/api/checkout/shopper-baskets/v2/organizations/${organizationId}/baskets?siteId=${siteId}&temporary=true`

    const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
            currency: currency,
            productItems: [
                {
                    productId: variant?.productId,
                    quantity: quantity
                }
            ]
        })
    })

    if (!response.ok) {
        throw new Error('Failed to create temporary basket')
    }

    return response.json()
}

export const useCreateTempBasket = (getTokenWhenReady, variant, quantity) => {
    const {currency} = useCurrency()
    return useQuery(
        ['tempBasket', variant, quantity],
        () => getTempBasket(getTokenWhenReady, variant, quantity, currency),
        {
            enabled: false // Disable automatic query execution
        }
    )
}
