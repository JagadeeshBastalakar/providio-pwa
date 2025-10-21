/*
 * This is used to attach payment method to customer and then update payment method
 */
import Stripe from 'stripe'

export default async function (stripeAPIKeysResults, req, res) {
    const stripe = Stripe(stripeAPIKeysResults.secretkey)
    const {pmid, customerId, billingAddress} = req.body
    const paymentMethodId = pmid
    const billingAddgObj = {
        address: {
            city: billingAddress?.city,
            country: billingAddress?.countryCode?.value,
            line1: billingAddress?.address1,
            line2: billingAddress?.address2,
            postal_code: billingAddress?.postalCode,
            state: billingAddress?.stateCode
        },
        name: billingAddress?.fullName,
        phone: billingAddress?.phone
    }

    try {
        // attach paymenthod to customer
        await stripe.paymentMethods.attach(paymentMethodId, {
            customer: customerId
        })

        const updatePaymentMethodResult = await stripe.paymentMethods.update(paymentMethodId, {
            billing_details: billingAddgObj
        })

        res.status(200).send({
            updatePaymentMethodResult: updatePaymentMethodResult
        })
    } catch (error) {
        res.status(400).send({error: error.message})
    }
}
