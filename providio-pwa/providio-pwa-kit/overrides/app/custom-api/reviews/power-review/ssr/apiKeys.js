/**
 * This is used to fetch PowerReview Api Keys from env file
 */
async function getPowerReviewAPIKeys() {
    const powerReviewApiKey = process.env['POWER_REVIEW_API_KEY']
    const merchantGroupID = process.env['POWER_REVIEW_MERCHANT_GROUP_ID']
    const merchantID = process.env['POWER_REVIEW_MERCHANT_ID']

    return {
        powerReviewApiKey,
        merchantGroupID,
        merchantID
    }
}

export default getPowerReviewAPIKeys
