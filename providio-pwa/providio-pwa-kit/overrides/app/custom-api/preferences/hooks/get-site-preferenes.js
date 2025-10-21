import {useEffect, useState} from 'react'
import {useQuery} from '@tanstack/react-query'
import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'
import {getConfig} from '@salesforce/pwa-kit-runtime/utils/ssr-config'

export const GetSitePrefrences = () => {
    const {app} = getConfig()
    const {organizationId, siteId} = app.commerceAPI.parameters
    const [preferences, setPreferences] = useState([])

    const getAdminOauthToken = async () => {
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
    const fetchPreferences = async () => {
        const token = await getAdminOauthToken(organizationId)
        if (token) {
            const apiUrl = `${getAppOrigin()}/mobify/proxy/api/configuration/preferences/v1/organizations/${organizationId}/site-custom-preferences?siteId=${siteId}`
            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token.access_token}`
                }
            }).then((res) => {
                return res.json()
            })

            return response
        }
    }

    // fetch site custom preferences
    const {data} = useQuery({
        queryKey: ['preferences'],
        queryFn: async () => fetchPreferences(),
        cacheTime: Number(process.env.SITEPREFERENCE_CAHCE_TIME)
    })

    useEffect(() => {
        if (data) {
            const getPreferences = () => {
                setPreferences(data)
            }
            getPreferences()
        }
    }, [data])

    const getcustomPreferencevalue = (id) => {
        if (preferences?.data?.length > 0) {
            const preference = preferences.data.find((pref) => pref.id === id)
            return preference ? preference.value : null
        }
    }

    return {getcustomPreferencevalue}
}
