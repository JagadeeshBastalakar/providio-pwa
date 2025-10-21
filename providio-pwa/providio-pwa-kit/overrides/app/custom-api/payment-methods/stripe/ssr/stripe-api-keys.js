/*
 * This is used to fetch Stripe Api Keys from env file
 */
export default async function () {
    const publishableKey = process.env['STRIPE_PUBLISHABLE_KEY']
    const secretKey = process.env['STRIPE_SECRET_KEY']

    return {
        publishablekey: publishableKey,
        secretkey: secretKey
    }
}
