import React from 'react'
import {useContentSlots} from '../../hooks/use-content-slot'

const HtmlContentSlot = (props) => {
    const params = props
    const getContentSlot = useContentSlots(params)
    const contentSlot = getContentSlot?.find((item) => item)?.slot_content

    return <div dangerouslySetInnerHTML={{__html: contentSlot?.body?.default?.source}} />
}

export default HtmlContentSlot
