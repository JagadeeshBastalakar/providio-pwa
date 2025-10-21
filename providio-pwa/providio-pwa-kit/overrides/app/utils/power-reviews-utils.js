import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

/**************** power Review Ratings for product-tiles****************/

export const getPowerReviewAPIKeys = async () => {
    const appOrigin = getAppOrigin()

    try {
        const powerReviewApiKey = process.env['POWER_REVIEW_API_KEY']
        const merchantGroupID = process.env['POWER_REVIEW_MERCHANT_GROUP_ID']
        const merchantID = process.env['POWER_REVIEW_MERCHANT_ID']
        const prApikeysURL = `${appOrigin}/powerreview-api-keys`
        if (!powerReviewApiKey || !merchantGroupID || !merchantID) {
            return
        }
        const response = await fetch(prApikeysURL, {method: 'POST'})
        const prAPIKeysResult = await response.json()
        return prAPIKeysResult
    } catch (error) {
        console.error('Error fetching PowerReview API keys:', error)
        return null
    }
}

export const showTileRatings = async (result) => {
    if (!result) return
    const productTileList = document.querySelectorAll('.category-snippet')
    const prReviewClassList = document.querySelectorAll('.pr-snippet.pr-category-snippet')
    const prNoReviewClassList = document.querySelectorAll('.pr-no-reviews')
    let pageIdValue = ''
    let prStruct = []
    let reviewObj

    productTileList.forEach((productTileItem) => {
        pageIdValue = productTileItem.id.substring(17)
        reviewObj = {
            api_key: result.powerReviewApiKey,
            merchant_group_id: result.merchantGroupID,
            merchant_id: result.merchantID,
            page_id: pageIdValue,
            components: {
                CategorySnippet: productTileItem.id
            }
        }
        if (!(prStruct.filter((e) => e.page_id === pageIdValue).length > 0)) {
            prStruct.push(reviewObj)
        }
    })

    if (
        typeof POWERREVIEWS != 'undefined' &&
        prReviewClassList.length < 1 &&
        prNoReviewClassList.length < 1
    ) {
        window.POWERREVIEWS.display.render(prStruct)
    }
}
