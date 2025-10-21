import {ShopperBaskets} from 'commerce-sdk-isomorphic'
import {getConfig} from '@salesforce/pwa-kit-runtime/utils/ssr-config'

async function updateShippingAddress(req, res) {
    try {
        const {app: appConfig} = getConfig()
        const shopperBaskets = new ShopperBaskets({
            ...appConfig.commerceAPI,
            headers: {authorization: req.headers.authorization}
        })

        const {data} = req.body

        const basket = await shopperBaskets.updateShippingAddressForShipment({
            body: {
                firstName: data?.firstName,
                lastName: data?.lastName,
                address1: data?.address1,
                address2: data?.address2,
                city: data?.city,
                countryCode: data?.countryCode,
                postalCode: data?.postalCode,
                stateCode: data?.stateCode
            },
            parameters: {
                basketId: req.headers.basketid,
                shipmentId: 'me'
            }
        })

        res.status(200).send({
            basket: basket
        })
    } catch (err) {
        console.log('updateShippingAddress', JSON.stringify(err))
        res.status(400).send({error: JSON.stringify(err)})
    }
}

export default updateShippingAddress
