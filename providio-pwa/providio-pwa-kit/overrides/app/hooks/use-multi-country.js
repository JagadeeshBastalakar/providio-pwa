import {useQuery} from '@tanstack/react-query'

const fetchCountriesData = async () => {
    const [countries, countryCodes] = await Promise.all([
        fetch(`/fetch-custom-objects`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({objectTypeId: 'Countries'})
        }).then((resp) => resp.json()),

        fetch(`/fetch-custom-objects`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({objectTypeId: 'countryCodes'})
        }).then((resp) => resp.json())
    ])

    return {countries, countryCodes}
}

const useMultiCountry = () => {
    const {
        data: multiCountriesObject,
        isLoading: isCountryObjLoading,
        error
    } = useQuery({
        queryKey: ['countriesObj'],
        queryFn: fetchCountriesData
    })
    const countriesObj = !isCountryObjLoading && multiCountriesObject
    const countries = countriesObj?.countries?.data
    const countryCodes = countriesObj?.countryCodes?.data

    return {countries, countryCodes, error}
}

export default useMultiCountry
