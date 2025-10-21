/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React from 'react'
import {useIntl} from 'react-intl'
import PropTypes from 'prop-types'
import {
    Grid,
    GridItem,
    SimpleGrid,
    Stack
} from '@salesforce/retail-react-app/app/components/shared/ui'
import useAddressFields from './useAddressFields'
import Field from '../field'
import {useCurrentCustomer} from '@salesforce/retail-react-app/app/hooks/use-current-customer'
import {MESSAGE_PROPTYPE} from '@salesforce/retail-react-app/app/utils/locale'
import {defaultFormTitleAriaLabel} from '../../constants'

const AddressFields = ({
    form,
    prefix = '',
    formTitleAriaLabel = defaultFormTitleAriaLabel,
    countryCodes,
    countries,
    countryCode,
    setCountryCode,
    postalCodeHideCountries
}) => {
    const {data: customer} = useCurrentCustomer()

    const fields = useAddressFields({form, prefix, countryCodes, countries, setCountryCode})
    const {options: stateOptions} = {...fields.stateCode}
    const emptyStateArrayOptions = ['', ' ']
    const hideStateField =
        Object.keys(stateOptions).length &&
        emptyStateArrayOptions.includes(stateOptions[0].value) &&
        emptyStateArrayOptions.includes(stateOptions[0].label)

    const hidePostalCode = postalCodeHideCountries?.includes(countryCode)

    const intl = useIntl()

    return (
        <Stack spacing={5} aria-label={intl.formatMessage(formTitleAriaLabel)}>
            <SimpleGrid columns={[1, 1, 2]} gap={5}>
                <Field {...fields.firstName} />
                <Field {...fields.lastName} />
            </SimpleGrid>
            <Field {...fields.phone} />
            <Field {...fields.countryCode} countryCodeValue={countryCode} />
            <Field {...fields.address1} />
            <Field {...fields.city} />
            <Grid templateColumns="repeat(8, 1fr)" gap={5}>
                <GridItem colSpan={[4, 4, 4]}>
                    {!hideStateField && <Field {...fields.stateCode} />}
                </GridItem>
                <GridItem colSpan={[4, 4, 4]}>
                    {!hidePostalCode && <Field {...fields.postalCode} />}
                </GridItem>
            </Grid>
            {customer.isRegistered && <Field {...fields.preferred} />}
        </Stack>
    )
}

AddressFields.propTypes = {
    /** Object returned from `useForm` */
    form: PropTypes.object.isRequired,

    /** Optional prefix for field names */
    prefix: PropTypes.string,

    /** Optional aria label to use for the address form */
    formTitleAriaLabel: MESSAGE_PROPTYPE,

    countryCodes: PropTypes.array,
    countries: PropTypes.object,
    postalCodeHideCountries: PropTypes.object,
    countryCode: PropTypes.string,
    setCountryCode: PropTypes.func
}

export default AddressFields
