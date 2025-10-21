import React from 'react'
import {useContentAsset} from '../../hooks/use-content-asset'

/**
 * Default Contet Asset to render the data fetched from Business Manager
 * @param props - The props will return the following data fetched from the footer.jsx
 *  id - Content Asset Id
 *  isAnyContentAssetAvailable - State value to update the availability of the content asset
 */

const ContentAsset = (props) => {
    const params = props
    const contentAsset = useContentAsset(params)

    return <div dangerouslySetInnerHTML={{__html: contentAsset}} />
}

export default ContentAsset
