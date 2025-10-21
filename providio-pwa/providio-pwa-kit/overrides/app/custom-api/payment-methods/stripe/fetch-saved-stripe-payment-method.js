/**
 * Fetches saved payment methods for a given Stripe customer ID.
 * @async
 * @param {string} c_stripeCustomerID - The Stripe customer ID to fetch payment methods for.
 * @returns {Array} - It returns an array of payment methods, or an empty array if there's an error.
 * @throws {Error} If there's an error fetching or processing the payment methods.
 */

const FetchSavedPaymentMethods = async (c_stripeCustomerID) => {
    try {
        const response = await fetch('/saved-payment', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({customerId: c_stripeCustomerID})
        })
        const data = await response.json()

        if (data.error) {
            console.error('Error while fetching stripe Paymentmethod:', data.error)
            const errorMessage = {
                id: 'update.stripe.paymentmethod.error',
                defaultMessage: 'Error occurred while updating payment method'
            }
            console.log(errorMessage)
            alert(errorMessage.defaultMessage)
            return []
        }

        return data.paymentMethods
    } catch (error) {
        console.error('Error fetching payment methods:', error)
        return []
    }
}

export default FetchSavedPaymentMethods
