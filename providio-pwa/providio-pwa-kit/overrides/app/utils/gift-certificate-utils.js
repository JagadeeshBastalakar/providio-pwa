import logger from '@salesforce/retail-react-app/app/utils/logger-instance'

/**
 * Add a gift certificate items to the Basket
 */
export const addGiftCertificateToBasket = async (
    getTokenWhenReady,
    giftCertificateData,
    basket
) => {
    try {
        const token = await getTokenWhenReady()
        const amountString = giftCertificateData.amount.replace(/[^0-9.-]+/g, '')
        const amount = parseFloat(amountString)
        const response = await fetch('/add-gift-certificate-to-basket', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                basketId: basket?.basketId,
                token: token,
                amount: amount,
                recipientEmail: giftCertificateData.recipientEmail,
                shipmentId: 'me',
                recipientName: giftCertificateData.recipientName,
                senderName: giftCertificateData.senderName,
                message: giftCertificateData.message
            })
        })

        const data = await response.json()
        if (data?.error) {
            logger.log('Error add Gift certificate to basket:', data.error)
            return false
        } else {
            return data
        }
    } catch (error) {
        logger.error('addGiftCertificateToBasket: exception occurred', error.message)
        return null
    }
}

/**
 * create gift certificate
 */
export const createGiftCertificate = async (gcData) => {
    try {
        const response = await fetch('/create-gift-certificate', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(gcData)
        })

        const data = await response.json()

        if (data?.error) {
            logger.log('Error while Gift certificate:', data.error)
            return false
        } else {
            logger.log('Successfully created gift certificate:', data)
            return true
        }
    } catch (error) {
        logger.error('Error creating gift certificate:', error.message)
        return false
    }
}

/**
 * getGiftCertificate code
 */
export const getGiftCertificate = async (getTokenWhenReady, result) => {
    try {
        const token = await getTokenWhenReady()
        const response = await fetch('/get-gift-certificate-code', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                token: token,
                giftCertificateCode: result.giftCertificateCode
            })
        })

        const data = await response.json()
        if (data?.error) {
            logger.log('Error while getting the gift certificate code:', data.error)
            return false
        } else {
            return data
        }
    } catch (error) {
        logger.error('getGiftCertificateCode: exception occurred', error.message)
        return null
    }
}

/**
 * Add paymentInstrument for giftCertificate
 */
export const addGcPaymentInstrument = async (getTokenWhenReady, result, basket) => {
    try {
        const token = await getTokenWhenReady()
        const response = await fetch('/add-gc-paymentInstrument-to-Basket', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                token: token,
                basketId: basket?.basketId,
                amount: result.amount,
                giftCertificateCode: result.giftCertificateCode,
                paymentMethodId: result.paymentMethodId
            })
        })

        const data = await response.json()
        if (data?.error) {
            logger.log(
                'Error while getting the gift certificate to payment Instrument:',
                data.error
            )
            return false
        } else {
            return data
        }
    } catch (error) {
        logger.error('addGcPaymentInstrument: exception occurred', error.message)
        return null
    }
}

/**
 * Remove paymentInstrument for giftCertificate
 */
export const removeGcPaymentInstrument = async (
    getTokenWhenReady,
    basket,
    paymentInstrumentIdToRemove
) => {
    try {
        const token = await getTokenWhenReady()
        const params = new URLSearchParams()
        params.append('token', token)
        params.append('basketId', basket.basketId)
        params.append('paymentInstrumentId', paymentInstrumentIdToRemove)
        params.append('siteId', process.env.COMMERCE_API_SITE_ID)
        const response = await fetch(`/remove-paymentInstrument-from-Basket?${params.toString()}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            }
        })

        const data = await response.json()
        if (data?.error) {
            logger.log(
                'Error while remove the gift certificate from payment Instrument:',
                data.error
            )
            return false
        } else {
            return data
        }
    } catch (error) {
        logger.error('removeGcPaymentInstrument: exception occurred', error.message)
        return null
    }
}

/**
 * Redeem Gift Certificate
 */
export const redeemGiftCertificate = async (getTokenWhenReady, orderId, locale) => {
    try {
        const token = await getTokenWhenReady()
        const localeValue = locale?.id || locale?.locale || locale?.default
        const params = new URLSearchParams()
        params.append('c_orderId', orderId)
        params.append('siteId', process.env.COMMERCE_API_SITE_ID)
        params.append('locale', localeValue)
        params.append('token', token)

        let response = await fetch('/redeem-gift-certificate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: params.toString()
        })

        const data = await response.json()
        if (!response.ok) {
            const errorData = await response.json()
            logger.error('Error while redeem gift certificate:', errorData)
            return false
        }

        if (data?.error) {
            logger.log('Error while redeemed Gift certificate:', data.error)
            return false
        } else {
            logger.log('Successfully redeemed gift certificate:', data)
            return true
        }
    } catch (error) {
        logger.error('Error while redeem gift certificate:', error.message)
        return false
    }
}
