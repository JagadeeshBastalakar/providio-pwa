import React, {Fragment} from 'react'
import PropTypes from 'prop-types'
import {FormattedMessage, useIntl} from 'react-intl'

// chakra components
import {
    Alert,
    Button,
    Stack,
    Text,
    Box,
    Heading,
    useMultiStyleConfig
} from '@salesforce/retail-react-app/app/components/shared/ui'

// hooks
import {useToast} from '@salesforce/retail-react-app/app/hooks/use-toast'
import {useForm} from 'react-hook-form'

// project components
import {AlertIcon} from '../icons'
import GiftCertificateFields from '../../components/forms/giftCertificate-fields'

// constants
import {GC_ADDED_TO_CART} from '../../constants'

const GiftCertificateForm = ({submitForm}) => {
    const {formatMessage} = useIntl()
    const form = useForm()
    const showToast = useToast()
    const showSuccess = () => {
        showToast({
            title: formatMessage(GC_ADDED_TO_CART),
            status: 'success'
        })
    }
    const styles = useMultiStyleConfig('GiftCertificate')
    return (
        <Fragment>
            <form
                onSubmit={form.handleSubmit(async (data) => {
                    await submitForm(data)
                    showSuccess()
                    form.resetField('amount')
                    form.resetField('description')
                    form.resetField('receipientEmail')
                    form.resetField('receipientName')
                    form.resetField('senderName')
                })}
                data-testid="sf-auth-modal-form-giftCertificate"
            >
                <Box
                    display="flex"
                    justifyContent="start"
                    alignItems="center"
                    borderBottom={'1px solid #dddddd'}
                    fontSize={'18px'}
                    fontWeight={'700'}
                    lineHeight={'24px'}
                    pb={'9px'}
                    mb={'10px'}
                >
                    <Heading as="h1" {...styles.gcFormHeading}>
                        <FormattedMessage
                            defaultMessage="Gift Certificate"
                            id="heading.giftcertificate"
                        />
                    </Heading>
                </Box>{' '}
                <Stack paddingTop={4} spacing={4} paddingLeft={4} paddingRight={4}>
                    {form.formState.errors?.global && (
                        <Alert status="error">
                            <AlertIcon color="red.500" boxSize={4} />
                            <Text fontSize="sm" ml={3}>
                                {form.formState.errors.global.message}
                            </Text>
                        </Alert>
                    )}
                    <GiftCertificateFields form={form} />
                    <Stack spacing={6} alignItems={'center'}>
                        <Button type="submit" h={35} isLoading={form.formState.isSubmitting}>
                            <FormattedMessage
                                defaultMessage="Add To Cart"
                                id="gift_certificate.button.addToCart"
                            />
                        </Button>
                    </Stack>
                </Stack>
            </form>
        </Fragment>
    )
}

GiftCertificateForm.propTypes = {
    submitForm: PropTypes.func,
    form: PropTypes.object
}

export default GiftCertificateForm
