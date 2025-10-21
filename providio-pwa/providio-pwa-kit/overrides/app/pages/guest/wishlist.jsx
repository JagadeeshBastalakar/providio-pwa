import React from 'react'
import {Box} from '@chakra-ui/react'
import Wishlist from '@salesforce/retail-react-app/app/pages/account/wishlist'

const GuestWishlist = () => (
    <Box bg="gray.100" color="gray.900">
        <Box mx={{base: 4, md: 10}} my={5}>
            <Wishlist />
        </Box>
    </Box>
)

export default GuestWishlist
