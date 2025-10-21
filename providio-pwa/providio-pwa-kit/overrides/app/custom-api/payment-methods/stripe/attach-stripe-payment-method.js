/**
 * Attaches a Stripe payment method to a customer.
 * @async
 * @param {Object} cardDetails - The details of the payment card.
 * @param {Object} customer - The customer details.
 * @returns {boolean} - it returns true if the payment method was attached successfully, false otherwise.
 * @throws {Error} If there's an error attaching the payment method.
 */

const AttachStripePaymentMethod = async (cardDetails, customer) => {
    try {
        const response = await fetch('/attach-payment', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                paymentMethodId: cardDetails?.pmid,
                customerId: customer?.c_stripeCustomerID
            })
        })
        const data = await response.json()
        if (data.error) {
            console.log('Error attaching stripe PaymentMethod:', data.error)
            const errorMessage = {
                id: 'attach.stripe.paymentmethod.error',
                defaultMessage: 'Error occurred while attaching payment method'
            }
            console.log(errorMessage)
            return false
        }

        return true
    } catch (error) {
        console.error('Error attaching payment method:', error.message)
        alert(error.message) // Display error message to user if desired
        return false
    }
}

export default AttachStripePaymentMethod
