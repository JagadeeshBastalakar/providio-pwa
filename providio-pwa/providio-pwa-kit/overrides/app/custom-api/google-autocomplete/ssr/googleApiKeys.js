/**
 * This is used to fetch Google Api Keys from env file
 */
export default async function () {
    const apikey = process.env['GOOGLE_API_KEY']

    return {
        googleAddressSuggestionsApiKey: apikey
    }
}
