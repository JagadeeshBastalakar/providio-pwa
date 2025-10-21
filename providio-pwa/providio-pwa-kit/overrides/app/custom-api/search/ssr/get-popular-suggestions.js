import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

async function getAdminOauthToken() {
    const tokenUrl = `${getAppOrigin()}/get-admin-token`
    return await fetch(tokenUrl, {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded'}
    })
        .then((res) => res.json())
        .then((json) => {
            return json
        })
}

export default async function getPopularSuggestions(req, res) {
    const localeValue = req?.query?.locale
    const queryParams = req?.query?.queryParams
    try {
        const token = await getAdminOauthToken()
        const apiUrl = `${getAppOrigin()}/mobify/proxy/api/custom/suggestions/v1/organizations/${
            process.env.COMMERCE_API_ORG_ID
        }/popular-suggestions?${queryParams}&siteId=${
            process.env.COMMERCE_API_SITE_ID
        }&locale=${localeValue}`

        const response = await fetch(apiUrl, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token.access_token}`
            }
        }).then((resp) => {
            return resp.json()
        })

        res.status(200).json({
            message: 'Popular Suggestions are fetched Successfully',
            data: response
        })
    } catch (error) {
        res.status(400).send({error: error.message, status: 'fail'})
    }
}
