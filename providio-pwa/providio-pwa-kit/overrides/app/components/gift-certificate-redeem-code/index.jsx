import React, {useState} from 'react'
import PropTypes from 'prop-types'
import {FormattedMessage, useIntl} from 'react-intl'
import {useForm} from 'react-hook-form'
import {useAccessToken, useShopperBasketsMutation} from '@salesforce/commerce-sdk-react'
import {
    Box,
    Button,
    Accordion,
    AccordionButton,
    AccordionItem,
    AccordionPanel,
    Link
} from '@salesforce/retail-react-app/app/components/shared/ui'
import {ChevronDownIcon, ChevronUpIcon} from '../icons'
import GiftCertificateRedeemCodeFields from '../../components/forms/gift-certificate-redeem-fields'
import {
    getGiftCertificate,
    addGcPaymentInstrument,
    removeGcPaymentInstrument
} from '../../utils/gift-certificate-utils'
import {useCurrentBasket} from '../../hooks/use-current-basket'

const GiftCertificateRedeemCode = ({setShowCC, setIsFormValid}) => {
    const {formatMessage} = useIntl()
    const {getTokenWhenReady} = useAccessToken()
    const {data: basket, refetch} = useCurrentBasket()
    const form = useForm({mode: 'onChange'})
    const {reset} = form
    const updatePaymentInstrumentInBasket = useShopperBasketsMutation(
        'updatePaymentInstrumentInBasket'
    )

    const [giftCertificate, setGiftCertificate] = useState({amount: ''})
    const [message, setMessage] = useState('')
    const [removeGCButton, setRemoveGcButton] = useState(false)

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

    const onRedeem = async () => {
        const {code} = form.getValues()
        try {
            setMessage('')
            const res = await getGiftCertificate(getTokenWhenReady, {giftCertificateCode: code})
            if (!res || !res.enabled) {
                setMessage(
                    formatMessage({
                        defaultMessage: 'Gift certificate has no balance or is invalid',
                        id: 'gift_certificate_redeem.no_balance'
                    })
                )
                setRemoveGcButton(true)
                return
            }

            // Get current gift certificate total from existing payment instruments
            const gcPaymentInstruments =
                basket?.paymentInstruments?.filter(
                    (pi) => pi?.paymentMethodId === 'GIFT_CERTIFICATE'
                ) || []
            const apliedGcTotal = gcPaymentInstruments.reduce((total, pi) => total + pi.amount, 0)
            // Calculate how much of the new gift certificate can be applied
            const remainingOrderTotal = basket?.orderTotal - apliedGcTotal
            const remainingGCAmount =
                res.balance > remainingOrderTotal ? remainingOrderTotal : res.balance

            const result = {
                giftCertificateCode: code,
                paymentMethodId: 'GIFT_CERTIFICATE',
                amount: remainingGCAmount
            }
            const isDuplicateGC = basket?.paymentInstruments?.some(
                (pi) =>
                    pi.paymentMethodId === 'GIFT_CERTIFICATE' &&
                    pi.maskedGiftCertificateCode === res.maskedGiftCertificateCode
            )
            if (isDuplicateGC) {
                return
            }
            const redeemRes = await addGcPaymentInstrument(getTokenWhenReady, result, basket)
            if (!redeemRes) {
                setMessage('')
                setMessage(
                    formatMessage({
                        defaultMessage: 'Failed to redeem gift certificate',
                        id: 'gift_certificate_redeem.failed'
                    })
                )
                setRemoveGcButton(true)
                return
            }
            await refetch()
            setRemoveGcButton(true)

            // Calculate the new total gift certificate amount
            const gcTotal = apliedGcTotal + remainingGCAmount

            // Check if gift certificates now cover the entire order
            if (gcTotal >= basket?.orderTotal) {
                // Case 1: Gift certificates cover the entire order total
                setShowCC(false)
                setIsFormValid(true)
            } else {
                // Case 2: Gift certificates partially cover the order total
                setShowCC(true)
                setIsFormValid(false)
                const paymentInstrument = basket?.paymentInstruments?.find(
                    (pi) => pi?.paymentMethodId === 'CREDIT_CARD'
                )
                if (paymentInstrument) {
                    const {paymentCard, paymentMethodId} = paymentInstrument
                    const remainingAmount = basket?.orderTotal - gcTotal

                    await updatePaymentInstrumentInBasket.mutateAsync({
                        parameters: {
                            basketId: basket.basketId,
                            paymentInstrumentId: paymentInstrument.paymentInstrumentId
                        },
                        body: {
                            amount: remainingAmount,
                            paymentCard: {
                                cardType: paymentCard?.cardType,
                                expirationMonth: paymentCard?.expirationMonth,
                                expirationYear: paymentCard?.expirationYear,
                                maskedNumber: paymentCard?.maskedNumber
                            },
                            paymentMethodId: paymentMethodId
                        }
                    })
                }
            }

            reset({code: ''})
        } catch (error) {
            setMessage('')
            setMessage(
                formatMessage({
                    defaultMessage: 'Failed to redeem gift certificate. Please try again.',
                    id: 'gift_certificate_redeem.error'
                })
            )
            setRemoveGcButton(true)
        }
    }

    const handleRemove = async (paymentInstrumentIdToRemove) => {
        const removeSuccess = await removeGcPaymentInstrument(
            getTokenWhenReady,
            basket,
            paymentInstrumentIdToRemove
        )

        if (removeSuccess) {
            await refetch()
        }
        setRemoveGcButton(false)
        const message = removeSuccess
            ? formatMessage({
                  defaultMessage: 'Gift certificate removed successfully',
                  id: 'gift_certificate_remove.success'
              })
            : formatMessage({
                  defaultMessage: 'Failed to remove gift certificate',
                  id: 'gift_certificate_remove.failed'
              })
        setMessage(message)
    }

    return (
        !basket?.giftCertificateItems && (
            <Accordion allowToggle>
                <AccordionItem>
                    {({isExpanded}) => (
                        <>
                            <AccordionButton
                                as={Button}
                                justifyContent="flex-start"
                                variant="link"
                                fontSize="sm"
                                color="blue.700"
                                rightIcon={isExpanded ? <ChevronUpIcon /> : <ChevronDownIcon />}
                                onClick={() => form.reset()}
                            >
                                <FormattedMessage
                                    defaultMessage="Redeem Gift Certificate"
                                    id="gift_certificate_redeem.heading"
                                />
                            </AccordionButton>
                            <AccordionPanel px={0} mb={4}>
                                <Box
                                    data-testid="gift-certificate-redeem-form"
                                    as="form"
                                    p={4}
                                    background="white"
                                    border="1px solid"
                                    borderColor="gray.100"
                                    borderRadius="base"
                                >
                                    <GiftCertificateRedeemCodeFields
                                        form={form}
                                        onCheckBalance={onCheckBalance}
                                        onRedeem={onRedeem}
                                        maxWidth="350px"
                                    />
                                    {message && (
                                        <Box
                                            mt={4}
                                            color={
                                                giftCertificate?.amount === 'invalid'
                                                    ? 'red.500'
                                                    : 'green.500'
                                            }
                                        >
                                            {message === true && giftCertificate?.amount ? (
                                                <FormattedMessage
                                                    defaultMessage="Card Amount - {amount}"
                                                    id="gift_certificate_amount"
                                                    values={{amount: giftCertificate?.amount}}
                                                />
                                            ) : (
                                                <>{message}</>
                                            )}
                                        </Box>
                                    )}

                                    {/*Display all redeemed gift certificates */}
                                    {basket?.paymentInstruments
                                        ?.filter((pi) => pi.paymentMethodId === 'GIFT_CERTIFICATE')
                                        ?.map((pi) => (
                                            <Box
                                                key={pi.paymentInstrumentId}
                                                mt={2}
                                                color="green.600"
                                            >
                                                <FormattedMessage
                                                    defaultMessage="Redeemed ${amount} from Gift Certifcate {maskedgc}"
                                                    id="gift_certificate.display"
                                                    values={{
                                                        amount: pi.amount,
                                                        maskedgc: pi.maskedGiftCertificateCode
                                                    }}
                                                />
                                                <Link
                                                    ml={2}
                                                    color="blue.600"
                                                    onClick={() =>
                                                        handleRemove(pi.paymentInstrumentId)
                                                    }
                                                    style={{cursor: 'pointer'}}
                                                >
                                                    <FormattedMessage
                                                        defaultMessage="Remove"
                                                        id="gift_certificate_redeem.remove_button"
                                                    />
                                                </Link>
                                            </Box>
                                        ))}
                                </Box>
                            </AccordionPanel>
                        </>
                    )}
                </AccordionItem>
            </Accordion>
        )
    )
}

GiftCertificateRedeemCode.propTypes = {
    setShowCC: PropTypes.func,
    setIsFormValid: PropTypes.func
}

export default GiftCertificateRedeemCode
