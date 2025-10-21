/**
 * This is used to fetch PayPal Api Keys from env file
 */
export default async function () {
    const clientID = process.env['PAYPAL_CLIENT_ID']

    return {
        clientID: clientID
    }
}
