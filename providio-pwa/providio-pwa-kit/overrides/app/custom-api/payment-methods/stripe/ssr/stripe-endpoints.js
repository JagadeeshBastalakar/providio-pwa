import stripeApiKeys from './stripe-api-keys'
import createStripeCustomer from './create-stripe-customer'
import updatePaymentIntent from './update-payment-intent'
import stripeConfirmPayment from './confirm-payment'
import createPaymentIntent from './create-payment-intent'
import createSetupIntent from './create-setup-intent'
import updatePaymentMethod from './update-payment-method'
import stripeUserSavedPaymentMethods from './stripe-user-saved-payment-methods'
import attachPaymentMethod from './attach-payment-method'
import detachPaymentMethod from './detach-payment-method'
import retrievePaymentIntent from './retrieve-payment-intent'
import createCutomerSession from './create-cutomer-session'

function registerStripeEndpoints(app) {
    // fetch stripe creadentials
    app.post('/stripe-api-keys', async (req, res) => {
        try {
            const stripeAPIKeysResults = await stripeApiKeys()
            res.status(200).send({
                publishablekey: stripeAPIKeysResults.publishablekey,
                secretkey: stripeAPIKeysResults.secretkey
            })
        } catch (error) {
            res.status(500).send(error)
        }
    })
    // create customer
    app.post('/create-stripe-customer', async (req, res) => {
        createStripeCustomer(req, res)
    })
    // create payment intent
    app.post('/create-payment-intent', async (req, res) => {
        createPaymentIntent(req, res)
    })
    // update payment intent
    app.post('/update-payment-intent', async (req, res) => {
        updatePaymentIntent(req, res)
    })
    // confirm stripe payment
    app.post('/confirm-stripe-payment', async (req, res) => {
        stripeConfirmPayment(req, res)
    })
    // update Payment method
    app.post('/update-payment-method', async (req, res) => {
        updatePaymentMethod(req, res)
    })
    // stripe fetch saved payment
    app.post('/saved-payment', async (req, res) => {
        stripeUserSavedPaymentMethods(req, res)
    })
    // stripe detach payment from customer
    app.post('/detach-payment', async (req, res) => {
        detachPaymentMethod(req, res)
    })
    // stripe detach payment from customer
    app.post('/attach-payment', async (req, res) => {
        attachPaymentMethod(req, res)
    })
    // stripe retrive payment
    app.post('/retrieve-stripe-payment', async (req, res) => {
        retrievePaymentIntent(req, res)
    })
    // stripe retrive customer session
    app.post('/create-customer-session', async (req, res) => {
        createCutomerSession(req, res)
    })
    app.post('/create-setup-intent', async (req, res) => {
        createSetupIntent(req, res)
    })
}

export {registerStripeEndpoints}
