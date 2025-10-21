/**
 ** Creates a Stripe customer or retrieves an existing Stripe customer ID for a registered customer.
 * @async
 * @param {string} fullName - The full name of the customer.
 * @param {Object} customer - The customer object containing customer details.
 * @param {Function} updateCustomerMutation - The function to update customer information in the database.
 * @returns {string|null>} - It returns the Stripe customer ID or null if there was an error.
 * @throws {Error} If there's an error during the Stripe customer creation process.
 */

const getStripeCustomer = async (fullName, customer, updateCustomerMutation) => {
    const {customerId, isRegistered, c_stripeCustomerID} = customer

    if (isRegistered && !c_stripeCustomerID) {
        try {
            const stripeCustomerID = await createStripeCustomerApiCall(fullName, customer)
            if (stripeCustomerID) {
                updateCustomerMutation.mutate(
                    {
                        parameters: {customerId},
                        body: {c_stripeCustomerID: stripeCustomerID}
                    },
                    {
                        onSuccess: () => {
                            console.log('Stripe customer ID created', stripeCustomerID)
                        }
                    }
                )
                return stripeCustomerID
            }
        } catch (error) {
            console.error('Error while creating Stripe customer:', error)
        }
    } else if (isRegistered && c_stripeCustomerID) {
        console.log('Stripe customer ID exists:', c_stripeCustomerID)
        return c_stripeCustomerID
    } else {
        return await createStripeCustomerApiCall(fullName, customer)
    }
}

const createStripeCustomerApiCall = async (fullName, customer) => {
    try {
        const response = await fetch('/create-stripe-customer', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                name: fullName,
                email: customer?.email
            })
        })

        const data = await response.json()
        if (data?.error) {
            alert(data.error)
            return null
        } else {
            console.log('stripe customer: ', data?.createStripeCustomerResult?.id)
            return data?.createStripeCustomerResult?.id
        }
    } catch (error) {
        console.error('Error in createStripeCustomerApiCall:', error)
        return null
    }
}

export default getStripeCustomer
