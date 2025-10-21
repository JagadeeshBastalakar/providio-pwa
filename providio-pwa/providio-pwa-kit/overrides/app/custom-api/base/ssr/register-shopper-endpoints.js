import shippingMethods from './shipping-methods'
import getPopularSuggestions from '../../search/ssr/get-popular-suggestions'
import mergeWishlist from '../../wishlist/ssr/merge-wishlist'
import guestOrderLookup from '../../order/ssr/guest-order-lookup'

function registerShopperEndpoints(app) {
    // get shipping methods
    app.get('/shipping-methods', async (req, res) => {
        shippingMethods.getShippingMethods(req, res)
    })
    app.post('/shipping-methods', async (req, res) => {
        shippingMethods.setShippingMethod(req, res)
    })

    // get popular suggestions
    app.get('/popular-suggestions', async (req, res) => {
        getPopularSuggestions(req, res)
    })

    // merge wishlist
    app.post('/merge-wishlist', async (req, res) => {
        mergeWishlist(req, res)
    })

    // guest order look-up
    app.get('/guestOrderLookUp', async (req, res) => {
        guestOrderLookup(req, res)
    })
}

export {registerShopperEndpoints}
