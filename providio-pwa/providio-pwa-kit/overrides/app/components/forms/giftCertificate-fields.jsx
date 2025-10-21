import React from 'react'
import PropTypes from 'prop-types'
import {Stack} from '@salesforce/retail-react-app/app/components/shared/ui'
import useGiftCertificateFields from './use-giftCertificate-fields'
import Field from '@salesforce/retail-react-app/app/components/field'

const GiftCertificateFields = ({form, prefix = ''}) => {
    const fields = useGiftCertificateFields({form, prefix})

    return (
        <Stack spacing={5}>
            <Field {...fields.amount} />
            <Field {...fields.receipientName} />
            <Field {...fields.receipientEmail} />
            <Field {...fields.senderName} />
            <Field {...fields.Description} />
        </Stack>
    )
}

GiftCertificateFields.propTypes = {
    /** Object returned from `useForm` */
    form: PropTypes.object.isRequired,

    /** Optional prefix for field names */
    prefix: PropTypes.string
}

export default GiftCertificateFields
