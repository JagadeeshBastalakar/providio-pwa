import React from 'react'
import {useContentSlots} from '../../hooks/use-content-slot'
import {Box} from '@salesforce/retail-react-app/app/components/shared/ui'
import {useCategory} from '@salesforce/commerce-sdk-react'

const CategoryContentSlot = (props) => {
    const params = props
    const getContentSlot = useContentSlots(params)
    const contentSlot = getContentSlot?.find((item) => item)?.slot_content
    const categoryData = useCategory({
        parameters: {
            id: contentSlot?.category_ids[0],
            levels: 1
        }
    })

    return (
        <Box className={'category-content-slot'}>
            <h1>{categoryData?.data?.pageDescription}</h1>
        </Box>
    )
}

export default CategoryContentSlot
