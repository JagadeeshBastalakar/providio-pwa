import React from 'react'
import {FormattedMessage} from 'react-intl'
import {
    Box,
    Text,
    Image,
    ListItem,
    Heading
} from '@salesforce/retail-react-app/app/components/shared/ui'
import {UnorderedList} from '@chakra-ui/react'
import {getAssetUrl} from '@salesforce/pwa-kit-react-sdk/ssr/universal/utils'

const GiftCertificateImage = () => {
    return (
        <Box p={5} maxW="600px" mx="auto">
            <Heading as="h2" size="lg" mb={4}>
                <FormattedMessage
                    defaultMessage="Purchase an Online Gift Certificate"
                    id="heading.purchase.gift.certificate"
                />
            </Heading>
            <Box display="flex" justifyContent="center" mb={4}>
                <Image
                    src={getAssetUrl('static/img/gift-certificates.png')}
                    alt="Gift Certificates"
                />
            </Box>
            <UnorderedList spacing={3} mb={4} ml={'50'}>
                <ListItem>
                    <FormattedMessage
                        defaultMessage="Delivered by email within hours"
                        id="list.item.gc.description"
                    />
                </ListItem>
                <ListItem>
                    <FormattedMessage defaultMessage="Send as email" id="list.item.gc.email" />
                </ListItem>
                <ListItem>
                    <FormattedMessage defaultMessage="Use online only" id="list.item.gc.online" />
                </ListItem>
                <ListItem>
                    <FormattedMessage
                        defaultMessage="Only redeemable in the country where purchased"
                        id="list.item.gc.reedemable"
                    />
                </ListItem>
            </UnorderedList>
            <Heading as="h3" size="md" mb={2}>
                <FormattedMessage
                    defaultMessage="Online Gift Certificate General Information"
                    id="list.item.gc.general"
                />
            </Heading>
            <Text>
                <FormattedMessage
                    defaultMessage="Online Gift Certificates can be ordered in any amount between $5.00 and $5000.00.
                        They are sent via email to any individual with a valid email address. The recipient
                        of an online gift certificate will receive an email with a gift certificate code
                        redeemable only at Salesforce. The code is activated within 24 hours after receiving
                        the email."
                    id="list.item.gc.orderable"
                />
            </Text>
        </Box>
    )
}

export default GiftCertificateImage
