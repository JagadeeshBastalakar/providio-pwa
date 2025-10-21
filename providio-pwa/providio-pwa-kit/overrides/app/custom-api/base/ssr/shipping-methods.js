import {getConfig} from '@salesforce/pwa-kit-runtime/utils/ssr-config'
import {ShopperBaskets} from 'commerce-sdk-isomorphic'

async function getShippingMethods(req, res) {
    try {
        const {app: appConfig} = getConfig()
        const shopperBaskets = new ShopperBaskets({
            ...appConfig.commerceAPI,
            headers: {authorization: req.headers.authorization}
        })

        const shippingMethodsResponse = await shopperBaskets.getShippingMethodsForShipment({
            parameters: {
                basketId: req.headers.basketid,
                shipmentId: 'me'
            }
        })

        res.status(200).send({
            shippingMethods: shippingMethodsResponse
        })
    } catch (error) {
        res.status(400).send({error: JSON.stringify(error)})
    }
}

async function setShippingMethod(req, res) {
    try {
        const {app: appConfig} = getConfig()
        const shopperBaskets = new ShopperBaskets({
            ...appConfig.commerceAPI,
            headers: {authorization: req.headers.authorization}
        })

        const basket = await shopperBaskets.updateShippingMethodForShipment({
            body: {
                id: req.body.shippingMethodId
            },
            parameters: {
                basketId: req.headers.basketid,
                shipmentId: 'me'
            }
        })

        res.status(200).send({
            basket: basket
        })
    } catch (error) {
        res.status(400).send({error: JSON.stringify(error)})
    }
}

export default {getShippingMethods, setShippingMethod}
