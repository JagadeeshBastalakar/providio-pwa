import {useIntl} from 'react-intl'

export default function useGiftCertificateRedeemFields({
    form: {
        control,
        formState: {errors}
    },
    prefix = ''
}) {
    const {formatMessage} = useIntl()

    const fields = {
        code: {
            name: `${prefix}code`,
            label: formatMessage({
                defaultMessage: 'Gift Certificate Code',
                id: 'giftCertificate.label.code'
            }),
            type: 'text',
            placeholder: formatMessage({
                defaultMessage: 'Enter your Gift Certificate Code',
                id: 'giftCertificate.placeholder'
            }),
            rules: {
                required: formatMessage({
                    defaultMessage: 'Please enter a gift certificate code.',
                    id: 'giftCertificate.error.message.generic'
                })
            },
            error: errors[`${prefix}code`],
            control
        }
    }

    return fields
}
