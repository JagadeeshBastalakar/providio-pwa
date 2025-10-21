import React from 'react'
import PropTypes from 'prop-types'
import {FormattedMessage, FormattedNumber} from 'react-intl'
import {
    Box,
    Text,
    Image,
    Heading,
    Button,
    Divider,
    Flex
} from '@salesforce/retail-react-app/app/components/shared/ui'
import {getAssetUrl} from '@salesforce/pwa-kit-react-sdk/ssr/universal/utils'
import {useCurrency} from '@salesforce/retail-react-app/app/hooks'

const GiftCertificateItem = ({giftCertificate, onClick}) => {
    const {currency} = useCurrency()
    return (
        <>
            <Box
                key={giftCertificate.giftCertificateItemId}
                borderWidth="1px"
                borderRadius="lg"
                overflow="hidden"
                p={4}
                backgroundColor="white"
            >
                <Heading as="h1" fontSize="2xl" mb={2}>
                    <FormattedMessage
                        defaultMessage="Gift Certificate"
                        id="heading.giftcertificate"
                    />
                </Heading>
                <Divider />
                <Flex>
                    <Box mt={8}>
                        <Image
                            src={getAssetUrl('static/img/gift-certificates-v1.png')}
                            alt="Gift Certificates"
                        />
                    </Box>
                    <Box ml={3}>
                        <Text pt={2}>
                            <strong>
                                <FormattedMessage
                                    defaultMessage="To Name:"
                                    id="giftCertificate.recipientName"
                                />
                            </strong>{' '}
                            {giftCertificate.recipientName}
                        </Text>
                        <Text>
                            <strong>
                                <FormattedMessage
                                    defaultMessage="To Email:"
                                    id="giftCertificate.recipientEmail"
                                />
                            </strong>{' '}
                            {giftCertificate.recipientEmail}
                        </Text>
                        <Text>
                            <strong>
                                {' '}
                                <FormattedMessage
                                    defaultMessage="From Name:"
                                    id="giftCertificate.senderName"
                                />
                            </strong>{' '}
                            {giftCertificate.senderName}
                        </Text>
                        <Text>
                            <strong>
                                <FormattedMessage
                                    defaultMessage="Amount:"
                                    id="giftCertificate.amount"
                                />
                            </strong>{' '}
                            <FormattedNumber
                                value={giftCertificate.amount}
                                style="currency"
                                currency={currency}
                            />
                        </Text>
                        <Text>
                            <strong>
                                <FormattedMessage
                                    defaultMessage="Quantity:"
                                    id="giftCertificate.quantity"
                                />
                            </strong>{' '}
                            1
                        </Text>
                        <Text>
                            <strong>
                                <FormattedMessage
                                    defaultMessage="Total:"
                                    id="giftCertificate.total"
                                />
                            </strong>{' '}
                            <FormattedNumber
                                value={giftCertificate.amount * 1}
                                style="currency"
                                currency={currency}
                            />
                        </Text>
                        <Button variant="link" size="sm" onClick={onClick}>
                            <FormattedMessage
                                defaultMessage="Remove"
                                id="cart_secondary_button_group.action.remove"
                            />
                        </Button>
                    </Box>
                </Flex>
            </Box>
        </>
    )
}

GiftCertificateItem.propTypes = {
    giftCertificate: PropTypes.shape({
        giftCertificateItemId: PropTypes.string.isRequired,
        recipientName: PropTypes.string.isRequired,
        recipientEmail: PropTypes.string.isRequired,
        senderName: PropTypes.string.isRequired,
        amount: PropTypes.number.isRequired,
        quantity: PropTypes.number
    }).isRequired,
    onClick: PropTypes.func
}

export default GiftCertificateItem
