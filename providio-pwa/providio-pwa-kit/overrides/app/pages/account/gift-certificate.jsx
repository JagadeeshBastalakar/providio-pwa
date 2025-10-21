import React, {useState, useEffect, useRef} from 'react'
import {useForm} from 'react-hook-form'
import {Stack, Heading} from '@chakra-ui/layout'
import {FormattedMessage, useIntl} from 'react-intl'
import {Box} from '@salesforce/retail-react-app/app/components/shared/ui'
import {useAccessToken} from '@salesforce/commerce-sdk-react'
import {getGiftCertificate} from '../../utils/gift-certificate-utils'
import GiftCertificateRedeemCodeFields from '../../components/forms/account-gift-certificate-redeem-fields'

const AccountGiftCertificate = () => {
    const form = useForm()
    const {getTokenWhenReady} = useAccessToken()
    const {formatMessage} = useIntl()
    const headingRef = useRef()
    const [giftCertificate, setGiftCertificate] = useState({amount: ''})
    const [message, setMessage] = useState('')
    const {reset} = form
    useEffect(() => {
        // Focus the 'Gift Certificate' header when the component mounts for accessibility
        headingRef?.current?.focus()
    }, [])

    const onCheckBalance = async () => {
        const {code} = form.getValues()
        try {
            const result = {giftCertificateCode: code}
            const res = await getGiftCertificate(getTokenWhenReady, result)

            if (res && res.enabled) {
                setMessage(true)
                setGiftCertificate({...giftCertificate, amount: res.balance})
            } else {
                setMessage(
                    formatMessage({
                        defaultMessage: 'Invalid Gift Certificate code',
                        id: 'giftCertificate.error.invalid'
                    })
                )
                setGiftCertificate({...giftCertificate, amount: 'invalid'})
            }
            // Reset the form
            reset({code: ''})
        } catch (error) {
            setMessage(
                formatMessage({
                    defaultMessage: 'Failed to check balance. Please try again.',
                    id: 'giftCertificate.error.message.checkBalance'
                })
            )
        }
    }

    return (
        <Stack spacing={4} data-testid="account-giftCertificate-page">
            <Heading as="h1" fontSize="2xl" tabIndex="0" ref={headingRef}>
                <FormattedMessage
                    defaultMessage="Gift Certificate"
                    id="account_giftCertificate.title.giftCertificate"
                />
            </Heading>
            <Box
                data-testid="gift-certificate-redeem-form"
                as="form"
                p={4}
                background="white"
                border="1px solid"
                borderColor="gray.100"
                borderRadius="base"
            >
                <GiftCertificateRedeemCodeFields form={form} onCheckBalance={onCheckBalance} />
                {message && (
                    <Box
                        mt={4}
                        color={giftCertificate?.amount === 'invalid' ? 'red.500' : 'green.500'}
                    >
                        {message === true ? (
                            <FormattedMessage
                                defaultMessage="Card Amount - {amount}"
                                id="gift_certificate_amount"
                                values={{amount: giftCertificate?.amount}}
                            />
                        ) : (
                            <>
                                <span>{message}</span>
                            </>
                        )}
                    </Box>
                )}
            </Box>
        </Stack>
    )
}

export default AccountGiftCertificate
