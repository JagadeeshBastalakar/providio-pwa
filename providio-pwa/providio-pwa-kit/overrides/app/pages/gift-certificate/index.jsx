import React from 'react'
import {useIntl} from 'react-intl'
import {Box, Flex, useStyleConfig} from '@salesforce/retail-react-app/app/components/shared/ui'
import Seo from '@salesforce/retail-react-app/app/components/seo'
import {useToast} from '@salesforce/retail-react-app/app/hooks/use-toast'
import {API_ERROR_MESSAGE} from '@salesforce/retail-react-app/app/constants'
import {useCurrentBasket} from '../../hooks/use-current-basket'
import {useAccessToken, useShopperBasketsMutation} from '@salesforce/commerce-sdk-react'
import GiftCertificateForm from '../../components/gift-certificate'
import GiftCertificateImage from '../../components/gift-certificate/gift-certificate-image'
import {addGiftCertificateToBasket} from '../../utils/gift-certificate-utils'

const GiftCertificate = () => {
    const {formatMessage} = useIntl()
    const {data: basket} = useCurrentBasket()
    const {getTokenWhenReady} = useAccessToken()
    const updateBasket = useShopperBasketsMutation('updateBasket')

    const showToast = useToast()
    const showError = (error) => {
        showToast({
            title: formatMessage(API_ERROR_MESSAGE),
            description: error.message || 'An unexpected error occurred.',
            status: 'error'
        })
    }

    const submitForm = async (data) => {
        try {
            const giftCertificateData = {
                amount: data.amount,
                recipientEmail: data.receipientEmail,
                shipmentId: 'me',
                recipientName: data.receipientName,
                senderName: data.senderName,
                message: data.description
            }

            const giftCertificates = await addGiftCertificateToBasket(
                getTokenWhenReady,
                giftCertificateData,
                basket
            )
            const totalGcAmount = giftCertificates.giftCertificateItems.reduce(
                (total, item) => total + item.amount,
                0
            )

            updateBasket.mutateAsync({
                parameters: {basketId: basket.basketId},
                body: {
                    c_gcTotal: totalGcAmount
                }
            })
        } catch (error) {
            showError(error)
        }
    }

    const styles = useStyleConfig('GiftCertificate')

    return (
        <Box data-testid="gift-certificate" bg="gray.50" py={[8, 16]} color={'#171717'}>
            <Seo title="Gift Certificate" description="Purchase a gift certificate" />
            <Flex {...styles.gc}>
                <Box {...styles.gcInfo}>
                    <GiftCertificateImage />
                </Box>
                <Box {...styles.gcForm}>
                    <GiftCertificateForm submitForm={submitForm} />
                </Box>
            </Flex>
        </Box>
    )
}

GiftCertificate.getTemplateName = () => 'gift-certificate'

export default GiftCertificate
