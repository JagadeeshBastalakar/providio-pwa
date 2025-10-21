/**
 ** Creates a payment intent for Stripe based on basket details and customer information.
 * @async
 * @param {Object} basket - The basket object containing order details.
 * @param {Object} customer - The customer object containing customer details.
 * @param {Function} updateCustomerMutation - The function to update customer information.
 * @param {string} currency - The currency code (e.g., 'USD', 'EUR').
 * @param {Object} site - The site object containing site-specific information.
 * @returns {Object} - It returns object containing details about the PaymentIntent.
 * @throws {Error} If there's an error during the payment intent creation process.
 */

import getStripeCustomer from './get-stripe-customer'

const GetStripePaymentIntent = async (basket, customer, updateCustomerMutation, currency, site) => {
    const authAmount = Math.round((basket?.orderTotal || basket?.productTotal) * 100)

    // Create customer ID and update it in the customer profile
    const stripeCustomerId = await getStripeCustomer(
        basket?.shipments[0]?.shippingAddress?.fullName,
        customer,
        updateCustomerMutation
    )
    const basketHasGCItems = !!basket?.giftCertificateItems
    const payment_method_types = basketHasGCItems ? ['card'] : []

    if (!stripeCustomerId) {
        throw new Error('Failed to create or retrieve Stripe customer ID')
    }

    const result = await fetch('/create-payment-intent', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            amount: authAmount,
            currency: currency,
            customer: stripeCustomerId,
            payment_method_types: payment_method_types,
            metadata: {
                site_id: site.id
            }
        })
    })
        .then((res) => res.json())
        .then((data) => data)
        .catch((error) => {
            console.error('Error creating payment intent:', error)
            throw error
        })

    return result
}

export default GetStripePaymentIntent
