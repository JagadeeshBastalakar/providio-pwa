import {useIntl} from 'react-intl'
import {emailRegex, nameRegex} from './formConstants'

export default function useGiftCertificateFields({
    form: {
        control,
        formState: {errors}
    },
    prefix = ''
}) {
    const {formatMessage} = useIntl()
    const fields = {
        amount: {
            name: `${prefix}amount`,
            label: formatMessage({
                defaultMessage: 'Amount',
                id: 'use_giftCertificate_fields.label.amount'
            }),
            defaultValue: '',
            type: 'text',
            placeholder: '$5.00',
            rules: {
                required: formatMessage({
                    defaultMessage: 'Please enter your Amount.',
                    id: 'use_giftCertificate_fields.error.required_amount'
                }),
                validate: (value) => {
                    const numericValue = parseFloat(value.replace('$', ''))
                    if (isNaN(numericValue) || numericValue < 5) {
                        return formatMessage({
                            defaultMessage: 'Amount must be greater than or equal to $5.00.',
                            id: 'use_giftCertificate_fields.error.min_amount'
                        })
                    }
                    return true
                }
            },
            error: errors[`${prefix}amount`],
            control
        },
        receipientName: {
            name: `${prefix}receipientName`,
            label: formatMessage({
                defaultMessage: 'Friend Name',
                id: 'use_giftCertificate_fields.label.receipientName'
            }),
            type: 'text',
            placeholder: 'Who is this for?',
            defaultValue: '',
            rules: {
                required: formatMessage({
                    defaultMessage: 'Please enter your receipient name.',
                    id: 'use_giftCertificate_fields.error.required_receipient_name'
                }),
                pattern: {
                    value: nameRegex,
                    message: formatMessage({
                        defaultMessage: 'Please enter a valid receipient name.',
                        id: 'use_giftCertificate_fields.label.valid.receipientName'
                    })
                }
            },
            error: errors[`${prefix}receipientName`],
            control
        },
        receipientEmail: {
            name: `${prefix}receipientEmail`,
            label: formatMessage({
                defaultMessage: 'Friend Email',
                id: 'use_giftCertificate_fields.label.receipientEmail'
            }),
            placeholder: 'you@email.com',
            type: 'email',
            defaultValue: '',
            rules: {
                required: formatMessage({
                    defaultMessage: 'Please enter a receipient email.',
                    id: 'use_giftCertificate_fields.error.required_receipient_email'
                })
            },
            pattern: {
                value: emailRegex,
                message: formatMessage({
                    defaultMessage: 'Please enter a valid receipient email address.',
                    id: 'use_giftCertificate_fields.label.valid.receipientEmail'
                })
            },
            error: errors[`${prefix}receipientEmail`],
            control
        },
        senderName: {
            name: `${prefix}senderName`,
            label: formatMessage({
                defaultMessage: 'Your Name',
                id: 'use_giftCertificate_fields.label.senderName'
            }),
            type: 'text',
            placeholder: 'Who is it from?',
            defaultValue: '',
            rules: {
                required: formatMessage({
                    defaultMessage: 'Please enter your sender name.',
                    id: 'use_giftCertificate_fields.error.required_sender_name'
                }),
                pattern: {
                    value: nameRegex,
                    message: formatMessage({
                        defaultMessage: 'Please enter a valid sender name.',
                        id: 'use_giftCertificate_fields.label.valid.senderName'
                    })
                }
            },
            error: errors[`${prefix}senderName`],
            control
        },
        Description: {
            name: `${prefix}description`,
            label: formatMessage({
                defaultMessage: 'Message',
                id: 'use_giftCertificate_fields.label.description'
            }),
            type: 'text',
            placeholder: 'Share a personal message here(optional)',
            defaultValue: '',
            control
        }
    }

    return fields
}
