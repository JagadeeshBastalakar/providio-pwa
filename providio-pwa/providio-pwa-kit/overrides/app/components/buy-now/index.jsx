import React, {useState, useEffect} from 'react'
import PropTypes from 'prop-types'
import {FormattedMessage} from 'react-intl'
// UI
import {Box, Button, useDisclosure} from '@salesforce/retail-react-app/app/components/shared/ui'
// Hooks
import {useAccessToken} from '@salesforce/commerce-sdk-react'
import {HTTPError} from '@salesforce/pwa-kit-react-sdk/ssr/universal/errors'
import LoadingSpinner from '@salesforce/retail-react-app/app/components/loading-spinner'
import {useCurrentCustomer} from '@salesforce/retail-react-app/app/hooks/use-current-customer'
import useMultiSite from '@salesforce/retail-react-app/app/hooks/use-multi-site'
import logger from '@salesforce/retail-react-app/app/utils/logger-instance'
// custom
import {useCreateTempBasket} from '../../hooks/basket/use-create-temp-basket'
import FetchSavedPaymentMethods from '../../custom-api/payment-methods/stripe/fetch-saved-stripe-payment-method'
import BuyNowModal from './buy-Now-Modal'
import {getTempBasket} from '../../custom-api/basket/get-temp-basket'
import {useCurrency} from '@salesforce/retail-react-app/app/hooks'

// preferences
import {useSiteCustomPreferences} from '../../hooks/use-site-custom-preferences'

const BuyNow = (props) => {
    const {buildUrl} = useMultiSite()
    const {getTokenWhenReady} = useAccessToken()
    const {data: customer} = useCurrentCustomer()
    const {isOpen, onOpen, onClose} = useDisclosure()

    const [tempBasket, setTempBasket] = useState(null)
    const [showLoading, setShowLaoding] = useState(false)
    const [paymentDetails, setPaymentDetails] = useState({})
    const [authToken, setAuthToken] = useState()
    const {getcustomPreferencevalue} = useSiteCustomPreferences()
    const paymentMethods = getcustomPreferencevalue('pwaPaymentsOnPDP')
    const buyNow = paymentMethods?.includes('buyNow')
    const {currency} = useCurrency()

    const {addresses, c_stripeCustomerID} = customer
    const {
        variant,
        product,
        quantity,
        paymentProvider,
        isBasketLoading,
        showInventoryMessage,
        handleBuyNowValidation
    } = props

    const {refetch: createTempBasket} = useCreateTempBasket(getTokenWhenReady, variant, quantity)

    useEffect(() => {
        const getToken = async () => {
            const token = await getTokenWhenReady()
            setAuthToken(token)
        }

        getToken()
    }, [])

    useEffect(() => {
        if (c_stripeCustomerID) {
            const fetchSavedPaymentMethods = async () => {
                try {
                    if (c_stripeCustomerID) {
                        const savedPayments = await FetchSavedPaymentMethods(c_stripeCustomerID)
                        if (savedPayments) {
                            setPaymentDetails(savedPayments)
                        }
                    }
                } catch (error) {
                    console.error('Error in fetching PaymentMethods :', error)
                }
            }
            fetchSavedPaymentMethods()
        }
    }, [c_stripeCustomerID])

    const handleBuyNow = async () => {
        try {
            const varientSelectionResult = await handleBuyNowValidation()
            if (varientSelectionResult) {
                if (customer.isRegistered && addresses?.length > 0 && paymentDetails?.length > 0) {
                    // for registered user, create a temp basket and Show Modal
                    const {data: currentBasket, error} = await createTempBasket()

                    if (error && error?.response?.status !== 404) {
                        throw new HTTPError(`HTTP Error ${error.response?.statusText} occurred.`)
                    }
                    setTempBasket(currentBasket)
                    onOpen()
                } else {
                    // for guest user, create a temp basket and redirect user to checkout page
                    setShowLaoding(true)
                    const tempBasket = await getTempBasket(
                        authToken,
                        variant?.productId,
                        quantity,
                        currency
                    )
                    localStorage.setItem('tempBasket', JSON.stringify(tempBasket))
                    let path
                    if (paymentProvider == 'stripe') {
                        path = buildUrl('/checkout/stripe')
                    } else if (paymentProvider == 'adyen') {
                        path = buildUrl('/checkout/adyen')
                    } else {
                        path = buildUrl('/checkout')
                    }
                    setShowLaoding(false)
                    window.location.href = path
                }
            }
        } catch (error) {
            logger.error('buy now', {
                namespace: 'buynow.handlebuynow',
                additionalProperties: {error: error.message}
            })
        }
    }

    return (
        <>
            {showLoading && <LoadingSpinner />}
            {buyNow && (
                <Button
                    key="buy-now-pdp-button"
                    onClick={handleBuyNow}
                    disabled={isBasketLoading || showInventoryMessage}
                    isLoading={isBasketLoading}
                    width="50%"
                    variant="buy-now"
                    marginBottom={4}
                >
                    <FormattedMessage id="product_view.button.buy_now" defaultMessage="Buy Now" />
                </Button>
            )}
            <Box>
                {isOpen && (
                    <BuyNowModal
                        isOpen={isOpen}
                        onOpen={onOpen}
                        onClose={onClose}
                        paymentDetails={paymentDetails}
                        tempBasket={tempBasket}
                        variant={variant}
                        product={product}
                    />
                )}
            </Box>
        </>
    )
}

BuyNow.propTypes = {
    variant: PropTypes.object,
    product: PropTypes.object,
    quantity: PropTypes.number,
    paymentProvider: PropTypes.string,
    isBasketLoading: PropTypes.bool,
    showInventoryMessage: PropTypes.bool,
    handleBuyNowValidation: PropTypes.func
}

export default BuyNow
