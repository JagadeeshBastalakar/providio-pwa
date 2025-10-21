import React from 'react'
import PropTypes from 'prop-types'
import {FormattedMessage} from 'react-intl'
import {Box, Button} from '@salesforce/retail-react-app/app/components/shared/ui'
import useGiftCertificateRedeemFields from '../../components/forms/useGiftCertificateRedeemFields'
import Field from '@salesforce/retail-react-app/app/components/field'

const GiftCertificateRedeemCodeFields = ({
    form,
    onCheckBalance,
    onRedeem,
    prefix = '',
    ...props
}) => {
    const fields = useGiftCertificateRedeemFields({form, prefix})
    const code = form.watch('code')

    return (
        <Box aria-labelledby="code-feedback" {...props}>
            <Field inputProps={{flex: 1, mr: 2}} {...fields.code}></Field>
            <Box display="flex" flexDirection="row" mt={'20px'}>
                <Button
                    type="button"
                    fontSize="sm"
                    isLoading={form.formState.isSubmitting}
                    disabled={code?.length < 3}
                    onClick={onCheckBalance}
                >
                    <FormattedMessage
                        defaultMessage="Check Balance"
                        id="giftCertificate.button.checkBalance"
                    />
                </Button>
                <Button
                    type="button"
                    fontSize="sm"
                    isLoading={form.formState.isSubmitting}
                    disabled={code?.length < 3}
                    ml={'50px'}
                    onClick={onRedeem}
                >
                    <FormattedMessage
                        defaultMessage="Apply"
                        id="gift_certificate_code_fields.button.apply"
                    />
                </Button>
            </Box>
        </Box>
    )
}

GiftCertificateRedeemCodeFields.propTypes = {
    /** Object returned from `useForm` */
    form: PropTypes.object.isRequired,

    /** Function to handle checking the balance */
    onCheckBalance: PropTypes.func.isRequired,

    /** Function to handle redeeming the gift certificate */
    onRedeem: PropTypes.func.isRequired,

    /** Optional prefix for field names */
    prefix: PropTypes.string
}

export default GiftCertificateRedeemCodeFields
