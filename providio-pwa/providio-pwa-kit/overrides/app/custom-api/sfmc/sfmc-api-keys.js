export default async function () {
    const clientId = process.env['SFMC_CLIENT_ID']
    const clientSecret = process.env['SFMC_CLIENT_SECRET']
    const apiUrl = process.env['SFMC_API_URL']
    const subDomain = process.env['SFMC_SUB_DOMAIN']
    const accounId = process.env['SFMC_ACCOUNT_ID']
    const accountEmailkey = process.env['SFMC_ACCOUNT_EMAIL_KEY']
    const odrConfirmEmailKey = process.env['SFMC_ODER_CONFIRM_EMAIL_KEY']
    const subscriberListId = process.env['SFMC_SUBSCRIBER_LIST_ID']

    return {
        clientId: clientId,
        clientSecret: clientSecret,
        apiUrl: apiUrl,
        subDomain: subDomain,
        accounId: accounId,
        accountEmailkey: accountEmailkey,
        odrConfirmEmailKey: odrConfirmEmailKey,
        SubscriberListId: subscriberListId
    }
}
