/**
 * Removes (detaches) a Stripe payment method.
 *
 * @async
 * @param {Object} payment - The payment object containing the payment method details.
 * @param {string} payment.id - The ID of the payment method (optional, if id is not present, pmid is used).
 * @returns {boolean} - It Returns true if the payment method was successfully detached, false otherwise.
 * @throws {Error} If there's an error detaching the payment method.
 */

const RemoveStripePayment = async (payment) => {
    const paymentMethodId = payment.id ? payment.id : payment.pmid
    try {
        const response = await fetch('/detach-payment', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({paymentMethodId})
        })

        const data = await response.json()

        if (data?.error) {
            console.log('Error while detaching stripe Paymentmethod:', data.error)
            const errorMessage = {
                id: 'update.stripe.paymentmethod.error',
                defaultMessage: 'Error occurred while detaching payment method'
            }
            alert(errorMessage.defaultMessage)
            return false
        } else {
            console.log('Successfully detached payment:', data)
            return true
        }
    } catch (error) {
        console.error('Error detaching payment method:', error.message)
        alert(error.message)
        return false
    }
}

export default RemoveStripePayment
