import React from 'react'
import {Box, Badge} from '@salesforce/retail-react-app/app/components/shared/ui'

const ProductBadges = (productDetail) => {
    const isBadge = productDetail?.product.c_badges
    const isBadgeColor = productDetail?.product.c_badgesColor
    return (
        <Box>
            {isBadge && (
                <Badge
                    position="absolute"
                    top="0"
                    left="0"
                    ml={2}
                    mt={2}
                    fontSize="15px"
                    variant="solid"
                    bg={isBadgeColor}
                    zIndex={2}
                >
                    {isBadge}
                </Badge>
            )}
        </Box>
    )
}
export default ProductBadges
