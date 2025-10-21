import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

// it is used fetch admin token
export const getAdminOauthToken = async () => {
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

/*
 * it is used to update orderSatus
 * New, Confirmed, ExportReady and transaction ID for paypal
 */

export const handleOrderStatus = async (params) => {
    const orderParams = typeof params === 'object' && params !== null ? params : {orderNo: params}
    const url = `${getAppOrigin()}/update-order-status`
    const result = await fetch(url, {
        method: 'PUT',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(orderParams)
    })
    return result
}
