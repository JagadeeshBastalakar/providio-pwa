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

export default async function getCustomObject(req, res) {
    try {
        const params = req?.body?.objectTypeId
        const token = await getAdminOauthToken()
        const apiUrl = `https://${process.env.HOST}/s/-/dw/data/${process.env.OCAPI_DATA_API_VERSION}/custom_objects_search/${params}`
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token.access_token}`
            },
            body: JSON.stringify({
                count: 200,
                query: {
                    match_all_query: {}
                },
                select: '(**)'
            })
        }).then((resp) => {
            return resp.json()
        })

        const data = response.hits

        res.status(200).json({
            message: 'Custom Objects are fetched Successfully',
            data: data
        })
    } catch (error) {
        res.status(400).send({error: error.message, status: 'fail'})
    }
}
