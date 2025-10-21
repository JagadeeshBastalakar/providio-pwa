import React, {useEffect, useState, Fragment} from 'react'
// Hooks
import {useCurrency} from '@salesforce/retail-react-app/app/hooks'
import useMultiSite from '@salesforce/retail-react-app/app/hooks/use-multi-site'
import useNavigation from '@salesforce/retail-react-app/app/hooks/use-navigation'
import {useCurrentBasket} from '../../hooks/use-current-basket'
import {useAccessToken, useShippingMethodsForShipment} from '@salesforce/commerce-sdk-react'
// stripe
import StripeExpressCheckout from './stripe-express-checkout'
import {StripeExpressCheckoutProvider} from '../contexts/stripe-express-chekout-context'

const StripeExpressCta = () => {
    const {currency} = useCurrency()
    const navigate = useNavigation()
    const {data: basket} = useCurrentBasket()
    const {locale, site, buildUrl} = useMultiSite()
    const {getTokenWhenReady} = useAccessToken()

    const [authToken, setAuthToken] = useState()

    useEffect(() => {
        const getToken = async () => {
            const token = await getTokenWhenReady()
            setAuthToken(token)
        }

        getToken()
    }, [])

    const [shippingOptionsData, setShippingOptionsData] = useState('')
    const shippingMethod = basket?.shipments?.[0]?.shippingMethod
    const {data: shippingMethods} = useShippingMethodsForShipment(
        {
            parameters: {
                basketId: basket?.basketId,
                shipmentId: 'me'
            }
        },
        {
            // only fetch if shippingOptions are not set
            enabled:
                !!basket?.basketId &&
                basket?.shipments?.length > 0 &&
                !shippingOptionsData &&
                shippingMethod?.id === '001',
            onSuccess: (data) => {
                setShippingOptionsData(data)
                return data
            }
        }
    )

    return (
        <Fragment>
            <StripeExpressCheckoutProvider
                basket={basket}
                navigate={navigate}
                locale={locale}
                site={site}
                currency={currency}
                buildUrl={buildUrl}
                shippingMethods={shippingMethods}
                authToken={authToken}
            >
                <StripeExpressCheckout />
            </StripeExpressCheckoutProvider>
        </Fragment>
    )
}

export default StripeExpressCta
