import React from 'react'
import PropTypes from 'prop-types'
import {FormattedMessage} from 'react-intl'
import {
    Box,
    Button,
    Flex,
    useBreakpointValue
} from '@salesforce/retail-react-app/app/components/shared/ui'
import useGiftCertificateRedeemFields from '../../components/forms/useGiftCertificateRedeemFields'
import Field from '@salesforce/retail-react-app/app/components/field'

const GiftCertificateRedeemCodeFields = ({form, onCheckBalance, prefix = ''}) => {
    const fields = useGiftCertificateRedeemFields({form, prefix})
    const code = form.watch('code')
    const isMobile = useBreakpointValue({base: true, md: false})

    return (
        <Box aria-labelledby="code-feedback" width={'100%'}>
            <Flex
                className={'input-box'}
                direction={'column'}
                mt={'20px'}
                gap={5}
                width={isMobile ? '' : '50%'}
            >
                <Field
                    className={'input-box'}
                    inputProps={{flex: 1, mr: 2}}
                    {...fields.code}
                ></Field>
                <Button
                    type="button"
                    fontSize="sm"
                    isLoading={form.formState.isSubmitting}
                    disabled={code?.length < 3}
                    onClick={onCheckBalance}
                    width={'50%'}
                    className={'button'}
                >
                    <FormattedMessage
                        defaultMessage="Check Balance"
                        id="giftCertificate.button.checkBalance"
                    />
                </Button>
            </Flex>
        </Box>
    )
}

GiftCertificateRedeemCodeFields.propTypes = {
    /** Object returned from `useForm` */
    form: PropTypes.object.isRequired,

    /** Function to handle checking the balance */
    onCheckBalance: PropTypes.func.isRequired,

    /** Optional prefix for field names */
    prefix: PropTypes.string
}

export default GiftCertificateRedeemCodeFields
