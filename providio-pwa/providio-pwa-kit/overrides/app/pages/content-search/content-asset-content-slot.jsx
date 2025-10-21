import React from 'react'
import {useContentSlots} from '../../hooks/use-content-slot'
import {Box} from '@salesforce/retail-react-app/app/components/shared/ui'
import ContentAsset from '../content-detail/content-asset'

const ContentAssetContentSlot = (props) => {
    const params = props
    const getContentSlot = useContentSlots(params)
    const contentSlot = getContentSlot?.find((item) => item)?.slot_content

    return (
        <Box className={'content-asset-content-slot'}>
            <ContentAsset id={contentSlot?.content_asset_ids[0]} />
        </Box>
    )
}

export default ContentAssetContentSlot
