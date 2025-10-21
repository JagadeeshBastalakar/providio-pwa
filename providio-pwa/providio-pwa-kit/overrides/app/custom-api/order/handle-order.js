/*
 * This is used to update order status based on adyen notifications
 * it updates order status, order export status, order confirmation status
 */

import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

export class HandleOrder {
    async getAdminOauthToken() {
        const tokenurl = `${getAppOrigin()}/get-admin-token`
        return await fetch(tokenurl, {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'}
        })
            .then((res) => res.json())
            .then((json) => {
                return json
            })
    }

    // execute API call
    async base(method, path, options) {
        try {
            const token = await this.getAdminOauthToken()
            const baseUrl = `https://${process.env.COMMERCE_API_SHORT_CODE}.api.commercecloud.salesforce.com/checkout/orders/v1/organizations/${process.env.COMMERCE_API_ORG_ID}/orders/${path}?siteId=${process.env.COMMERCE_API_SITE_ID}`

            return fetch(baseUrl, {
                method: method,
                body: options?.body || null,
                headers: {
                    'Content-Type': 'application/json',
                    authorization: `Bearer ${token.access_token}`,
                    ...options?.headers
                }
            })
        } catch (error) {
            throw new Error(`${error}`, {
                cause: error
            })
        }
    }

    async updateOrderStatus(orderNo, status) {
        const response = await this.base('PUT', `${orderNo}/status`, {
            body: JSON.stringify({status: status})
        })
        if (!response.ok) {
            const error = await response.text()
            throw new Error(`${response.status} ${response.statusText}`, {
                cause: error
            })
        }
        return response
    }

    async updateOrderExportStatus(orderNo, status) {
        const response = await this.base('PUT', `${orderNo}/export-status`, {
            body: JSON.stringify({status: status})
        })
        if (!response.ok) {
            const error = await response.text()
            throw new Error(`${response.status} ${response.statusText}`, {
                cause: error
            })
        }
        return response
    }

    async getOrder(orderNo) {
        const response = await this.base('GET', orderNo)
        if (!response.ok) {
            const error = await response.text()
            throw new Error(`${response.status} ${response.statusText}`, {
                cause: error
            })
        }
        return await response.json()
    }

    async updateOrderConfirmationStatus(orderNo, status) {
        const response = await this.base('PUT', `${orderNo}/confirmation-status`, {
            body: JSON.stringify({status: status})
        })
        if (!response.ok) {
            const error = await response.text()
            throw new Error(`${response.status} ${response.statusText}`, {
                cause: error
            })
        }
        return response
    }

    async updateOrderPaymentTransaction(orderNo, event) {
        const order = await this.getOrder(orderNo)
        if (order) {
            const paymentInstruemnts = order.paymentInstruments[0]
            const paymentInstrumentId = paymentInstruemnts.paymentInstrumentId
            const response = await this.base(
                'PATCH',
                `${orderNo}/payment-instruments/${paymentInstrumentId}/transaction`,
                {
                    body: JSON.stringify({
                        c_transactionID: orderNo,
                        c_Adyen_pspReference: event?.pspReference,
                        c_Adyen_Payment_Method_Variant: paymentInstruemnts?.paymentCard?.cardType,
                        c_Adyen_paymentMethod: event?.paymentMethod,
                        c_authCode: event?.eventCode
                    })
                }
            )
            if (!response.ok) {
                const error = await response.text()
                throw new Error(`${response.status} ${response.statusText}`, {
                    cause: error
                })
            }
            return response
        }
    }

    async updatePaypalOrderPaymentTransaction({
        orderNo,
        paypalOrderID,
        authorizedID = '',
        paymentInstrumentId,
        isPaypalPaymentSelected
    }) {
        if (isPaypalPaymentSelected) {
            const response = await this.base(
                'PATCH',
                `${orderNo}/payment-instruments/${paymentInstrumentId}/transaction`,
                {
                    body: JSON.stringify({
                        c_transactionId: paypalOrderID,
                        c_authorizedID: authorizedID
                    })
                }
            )
            if (!response.ok) {
                const error = await response.text()
                throw new Error(`${response.status} ${response.statusText}`, {
                    cause: error
                })
            }
            return response
        }
    }
}
