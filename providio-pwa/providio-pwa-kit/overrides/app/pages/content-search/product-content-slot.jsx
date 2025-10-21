import React from 'react'
import {useContentSlots} from '../../hooks/use-content-slot'
import {ProductTile} from '../../page-designer/assets'
import {Box} from '@salesforce/retail-react-app/app/components/shared/ui'

const ProductContentSlot = (props) => {
    const params = props
    const getContentSlot = useContentSlots(params)
    const contentSlot = getContentSlot?.find((item) => item)?.slot_content

    return (
        <Box className={'product-content-slot'}>
            {contentSlot?.product_ids.map((productId) => (
                <ProductTile key={productId} product={productId} />
            ))}
        </Box>
    )
}

export default ProductContentSlot
