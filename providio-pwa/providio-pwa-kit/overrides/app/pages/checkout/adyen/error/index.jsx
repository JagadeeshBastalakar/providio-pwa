import {
    Box,
    Container,
    Heading,
    Stack,
    Spinner,
    Center
} from '@salesforce/retail-react-app/app/components/shared/ui'
import React, {useEffect, useState} from 'react'
import {FormattedMessage} from 'react-intl'
// hooks
import {useShopperBasketsMutationHelper} from '@salesforce/commerce-sdk-react'
import useNavigation from '@salesforce/retail-react-app/app/hooks/use-navigation'
import {useCurrentBasket} from '../../../../hooks/use-current-basket'

const AdyenCheckoutErrorComponent = () => {
    const {addItemToNewOrExistingBasket} = useShopperBasketsMutationHelper()
    const {data: basket} = useCurrentBasket()
    const navigate = useNavigation()
    const [adyenBasket, setAdyenBasket] = useState(null)
    const [isLoading, setIsLoading] = useState(false)

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const reloadFlag = localStorage.getItem('reloadFlag')
            if (reloadFlag) {
                const adyenB = localStorage.getItem('adyenB')
                if (adyenB) {
                    setIsLoading(true)
                    setAdyenBasket(JSON.parse(adyenB))
                }
            } else if (basket?.productTotal > 0) {
                // if user closed the google pay in checkout
                localStorage.removeItem('adyenB')
                setIsLoading(false)
                navigate('/checkout/adyen')
            } else {
                localStorage.setItem('reloadFlag', 'true')
                window.location.reload()
            }
        }
    }, [])

    useEffect(() => {
        if (adyenBasket && basket?.productTotal === 0) {
            const addItemsTobasket = async () => {
                const productItems = adyenBasket?.productItems.map((product) => ({
                    productId: product.productId,
                    price: product.price,
                    quantity: product.quantity
                }))

                // add items from previous basket to new
                await addItemToNewOrExistingBasket(productItems)
                localStorage.removeItem('adyenB')
                localStorage.removeItem('reloadFlag')
                navigate('/cart')
            }

            addItemsTobasket()
        }
    }, [adyenBasket, basket?.productTotal])

    return (
        <Box background="gray.50" position="relative">
            <Container
                maxWidth="container.md"
                py={{base: 7, md: 16}}
                px={{base: 0, md: 4}}
                data-testid="sf-checkout-confirmation-container"
            >
                <Stack spacing={4}>
                    <Box layerStyle="card" rounded={[0, 0, 'base']} px={[4, 4, 6]} py={[6, 6, 8]}>
                        <Stack spacing={6} align="center">
                            <Heading align="center" fontSize={['2xl']}>
                                <FormattedMessage
                                    defaultMessage="Something went wrong. Try again!"
                                    id="global.error.ayen.something_went_wrong"
                                />
                            </Heading>
                        </Stack>
                    </Box>
                </Stack>
            </Container>
            {isLoading && (
                <Center
                    position="absolute"
                    top="0"
                    left="0"
                    right="0"
                    bottom="0"
                    bg="rgba(255, 255, 255, 0.8)"
                >
                    <Spinner size="xl" />
                </Center>
            )}
        </Box>
    )
}

export default AdyenCheckoutErrorComponent
