import {useIntl} from 'react-intl'

export default function useOrderLookupFields({
    form: {
        control,
        formState: {errors}
    },
    prefix = ''
}) {
    const {formatMessage} = useIntl()

    return {
        orderNumber: {
            name: `${prefix}orderNumber`,
            label: formatMessage({
                defaultMessage: '* Order number',
                id: 'use_order_lookup.label.orderNumber'
            }),
            placeholder: formatMessage({
                defaultMessage: 'Enter order number',
                id: 'use_order_lookup.placeholder.orderNumber'
            }),
            defaultValue: '',
            type: 'text',
            rules: {
                required: formatMessage({
                    defaultMessage: 'Order number is required',
                    id: 'use_order_lookup.validation.orderNumber.required'
                })
            },
            error: errors?.[`${prefix}orderNumber`],
            control
        },
        orderEmail: {
            name: `${prefix}orderEmail`,
            label: formatMessage({
                defaultMessage: '* Order Email',
                id: 'use_order_lookup.label.orderEmail'
            }),
            placeholder: formatMessage({
                defaultMessage: 'Enter order email',
                id: 'use_order_lookup.placeholder.orderEmail'
            }),
            defaultValue: '',
            type: 'email',
            autoComplete: 'email',
            rules: {
                required: formatMessage({
                    defaultMessage: 'Order email is required',
                    id: 'use_order_lookup.validation.orderEmail.required'
                })
            },
            error: errors?.[`${prefix}orderEmail`],
            control
        },
        billingPostalCode: {
            name: `${prefix}billingPostalCode`,
            label: formatMessage({
                defaultMessage: '* Billing postal code',
                id: 'use_order_lookup.label.billingPostalCode'
            }),
            placeholder: formatMessage({
                defaultMessage: 'Enter billing ZIP code',
                id: 'use_order_lookup.placeholder.billingPostalCode'
            }),
            defaultValue: '',
            type: 'text',
            rules: {
                required: formatMessage({
                    defaultMessage: 'Billing postal code is required',
                    id: 'use_order_lookup.validation.billingPostalCode.required'
                })
            },
            error: errors?.[`${prefix}billingPostalCode`],
            control
        }
    }
}
