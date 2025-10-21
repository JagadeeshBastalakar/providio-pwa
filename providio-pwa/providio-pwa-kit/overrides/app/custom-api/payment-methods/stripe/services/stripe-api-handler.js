import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

/*
 * used to convert string into camel Case
 */
export const camelCase = (str) => {
    // Using replace method with regEx
    return str
        .replace(/(?:^\w|[A-Z]|\b\w)/g, function (word, index) {
            return index == 0 ? word.toUpperCase() : word.toLowerCase()
        })
        .replace(/\s+/g, '')
}

// Retrieve payment method
export const retrievePaymentMethod = async (paymentMethodID) => {
    const url = `${getAppOrigin()}/retrieve-payment-method`
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({paymentMethodId: paymentMethodID})
        })
        const data = await response.json()
        if (data?.error) {
            alert(data?.error)
        } else {
            return data
        }
    } catch (error) {
        console.error('Error retrieving payment method:', error)
    }
}

// Update Stripe payment intent
export const updateStripePaymentIntent = async (
    orderNo,
    paymentIntentId,
    updatedAmount,
    payment_method_types
) => {
    const url = `${getAppOrigin()}/update-payment-intent`
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                paymentIntentId: paymentIntentId,
                orderNo: orderNo,
                updatedAmount: updatedAmount,
                payment_method_types: payment_method_types
            })
        })
        const data = await response.json()
        if (data?.error) {
            alert(data?.error)
        } else {
            return data
        }
    } catch (error) {
        console.error('Error updating payment intent:', error)
    }
}

// Confirm Stripe payment intent
export const confirmStripePaymentIntent = async (
    paymentIntentId,
    confirmationTokenId,
    confirmationUrl,
    payment_method_types
) => {
    const url = `${getAppOrigin()}/confirm-stripe-payment`
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                paymentIntentId,
                confirmationTokenId,
                confirmationUrl,
                payment_method_types: payment_method_types
            })
        })
        const data = await response.json()
        if (data?.error) {
            alert(data?.error)
        } else {
            return data
        }
    } catch (error) {
        console.error('Error confirming payment intent:', error)
    }
}

// retrieve stripe payment intent
export const retrieveStripePaymentIntent = async (client_secret) => {
    const url = `${getAppOrigin()}/retrieve-stripe-payment`
    const response = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            client_secret
        })
    })
        .then((response) => response.json())
        .then(function (result) {
            return result
        })

    return response
}

// create stripe customer session
export const createStripeCustomerSession = async (customerId) => {
    const url = `${getAppOrigin()}/create-customer-session`
    const response = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            customerId
        })
    })
        .then((response) => response.json())
        .then(function (result) {
            return result
        })

    return response
}

export const createStripeSetupIntent = async (customerId) => {
    const url = `${getAppOrigin()}/create-setup-intent`
    const response = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            customerId
        })
    })
        .then((response) => response.json())
        .then(function (result) {
            return result
        })

    return response
}
