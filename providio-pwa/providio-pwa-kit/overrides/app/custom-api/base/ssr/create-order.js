import {ShopperOrders} from 'commerce-sdk-isomorphic'
import {getConfig} from '@salesforce/pwa-kit-runtime/utils/ssr-config'

async function createOrder(req, res) {
    try {
        const {app: appConfig} = getConfig()
        const ShopperOrder = new ShopperOrders({
            ...appConfig.commerceAPI,
            headers: {authorization: req.headers.authorization}
        })

        const {data} = req.body

        const order = await ShopperOrder.createOrder({
            body: {
                basketId: data?.basketId
            }
        })

        res.status(200).send({
            order: order
        })
    } catch (err) {
        console.log('createOrder', JSON.stringify(err))
        res.status(400).send({error: JSON.stringify(err)})
    }
}

export default createOrder
