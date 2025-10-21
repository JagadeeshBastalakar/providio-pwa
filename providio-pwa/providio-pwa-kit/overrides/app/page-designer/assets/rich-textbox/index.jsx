import React from 'react'
import PropTypes from 'prop-types'
import {Box} from '@salesforce/retail-react-app/app/components/shared/ui'

export const RichTextBox = ({
    richText,
    contentPosition,
    color,
    bgcolor,
    fontWeight,
    textSizeDefault,
    textSizeTablet,
    textSizeDesktop
}) => {
    const text = richText?.value
    const textColor = color?.value
    const bckcolor = bgcolor?.value
    return (
        <Box
            textAlign={contentPosition}
            color={textColor}
            bgColor={bckcolor}
            fontWeight={fontWeight}
            fontSize={{base: textSizeDefault, md: textSizeTablet, lg: textSizeDesktop}}
            dangerouslySetInnerHTML={{
                __html: text
            }}
        ></Box>
    )
}

RichTextBox.propTypes = {
    richText: PropTypes.object,
    contentPosition: PropTypes.string,
    color: PropTypes.object,
    bgcolor: PropTypes.object,
    fontWeight: PropTypes.string,
    textSizeDefault: PropTypes.number,
    textSizeDesktop: PropTypes.number,
    textSizeTablet: PropTypes.number
}

export default RichTextBox
