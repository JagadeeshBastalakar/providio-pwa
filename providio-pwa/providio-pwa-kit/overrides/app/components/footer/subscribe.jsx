import React, {useState} from 'react'
import {FormattedMessage, useIntl} from 'react-intl'
import {Box, Text, Flex, Input, Button, useMultiStyleConfig} from '@chakra-ui/react'
import {EmailIcon, ArrowForwardIcon} from '@chakra-ui/icons'
import {useToast} from '@salesforce/retail-react-app/app/hooks/use-toast'
import {getSubscriptionData} from '../../utils/sfmc-utils'
import {sendSfmcNewsLetterEmail} from '../../custom-api/sfmc/services/sfmc-api-handler'
import {SFMC_Subscription_Success} from '../../constants'

const Subscribe = () => {
    const showToast = useToast()
    const {formatMessage} = useIntl()
    const styles = useMultiStyleConfig('Footer')
    const [email, setEmail] = useState('')
    const [emailError, setEmailError] = useState('')

    const validateEmail = (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        return emailRegex.test(email)
    }

    const handleEmailSignup = async (e) => {
        e.preventDefault()
        if (!email) {
            setEmailError(
                formatMessage({
                    id: 'newsletter.error.empty_email',
                    defaultMessage: 'Please enter email address'
                })
            )
            return
        }

        if (!validateEmail(email)) {
            setEmailError(
                formatMessage({
                    id: 'newsletter.error.invalid_email',
                    defaultMessage: 'Please enter a valid email address'
                })
            )
            return
        }
        setEmailError('')

        try {
            const subscriptionData = await getSubscriptionData(email)
            const subscribeResult = await sendSfmcNewsLetterEmail(subscriptionData)

            if (!subscribeResult) {
                showToast({
                    title: formatMessage(global.error.something_went_wrong),
                    status: 'error',
                    isClosable: true
                })
            } else if (subscribeResult?.success) {
                showToast({
                    title: formatMessage(SFMC_Subscription_Success),
                    status: 'success',
                    isClosable: true
                })
                setEmail('')
            }
        } catch (error) {
            console.error('Subscription error:', error)
            showToast({
                title: formatMessage(global.error.something_went_wrong),
                status: 'error',
                isClosable: true
            })
        }
    }

    return (
        <Box py="4" className="news-letter-subscription">
            <Text fontSize="md" mb="2">
                <FormattedMessage
                    defaultMessage="Email Sign Up"
                    id="footer.newsletter.email_subscribe"
                />
            </Text>
            <Text fontSize="sm" mb="4">
                <FormattedMessage
                    defaultMessage="Stay up-to-date with the latest deals, new arrivals, and more from etg."
                    id="footer.newsletter.email_description"
                />
            </Text>
            <Flex as="form" {...styles.newsLetterEmailContainer}>
                <Box p="2" bg="white">
                    <EmailIcon boxSize={6} color="gray.600" />
                </Box>
                <Input
                    placeholder={formatMessage({
                        id: 'newsletter.field.placeholder.enter_email',
                        defaultMessage: 'Enter Email Address'
                    })}
                    type="email"
                    value={email}
                    onChange={(e) => {
                        setEmail(e.target.value)
                        setEmailError('')
                    }}
                    aria-label="Email Address"
                    {...styles.newsLetterEmailInput}
                />
                <Button
                    {...styles.newsLetterSubmitbtn}
                    onClick={(e) => {
                        handleEmailSignup(e)
                    }}
                    aria-label="subscribed sucessfully"
                >
                    <ArrowForwardIcon boxSize={6} />
                </Button>
            </Flex>
            {emailError && (
                <Text fontSize="sm" mt="1">
                    {emailError}
                </Text>
            )}
        </Box>
    )
}

export default Subscribe
