import React from 'react'
import PropTypes from 'prop-types'
import {Stack} from '@salesforce/retail-react-app/app/components/shared/ui'
import useMultiCountryFields from './useMultiCountriesFields'
import Field from '@salesforce/retail-react-app/app/components/field'

const MultiCountriesFields = ({form, regions, countries, languages, sessionData, prefix = ''}) => {
    const {fields, loading} = useMultiCountryFields({
        form,
        regions,
        countries,
        languages,
        sessionData,
        prefix
    })

    if (loading) return <p>Loading...</p>

    return (
        <Stack spacing={5}>
            <Field {...fields.region} />
            <Field {...fields.country} />
            <Field {...fields.language} />
        </Stack>
    )
}

MultiCountriesFields.propTypes = {
    form: PropTypes.object.isRequired,
    regions: PropTypes.array.isRequired,
    countries: PropTypes.array.isRequired,
    languages: PropTypes.array.isRequired,
    sessionData: PropTypes.any,
    prefix: PropTypes.string
}

export default MultiCountriesFields
