import React, {useEffect} from 'react'
import {useLocation} from 'react-router-dom'
import {Flex, Box} from '@salesforce/retail-react-app/app/components/shared/ui'
import useMultiSite from '@salesforce/retail-react-app/app/hooks/use-multi-site'
import {getPowerReviewAPIKeys} from '../../utils/power-reviews-utils'
import {useAppOrigin} from '@salesforce/retail-react-app/app/hooks/use-app-origin'
const WriteReview = () => {
    const location = useLocation()
    const urlParams = new URLSearchParams(location.search)
    const {locale} = useMultiSite()
    const appOrigin = useAppOrigin()

    useEffect(() => {
        const writeReviews = async () => {
            const result = await getPowerReviewAPIKeys()
            const script = document.createElement('script')
            script.src = '//ui.powerreviews.com/stable/4.0/ui.js'
            const mounted = document.getElementById('pr-write')
            if (mounted && result) {
                script.addEventListener('load', () => {
                    if (typeof window !== 'undefined' && window.POWERREVIEWS) {
                        window.POWERREVIEWS.display.render({
                            api_key: result.powerReviewApiKey,
                            locale: locale,
                            merchant_group_id: result.merchantGroupID,
                            merchant_id: result.merchantID,
                            review_wrapper_url: '/write-a-review?pr=true',
                            page_id: urlParams.get('pr_page_id'),
                            return_url: appOrigin + '/product/' + urlParams.get('pr_page_id'),
                            components: {
                                Write: 'pr-write'
                            }
                        })
                    }
                })
                document.head.appendChild(script)

                return () => {
                    document.head.removeChild(script)
                }
            }
        }

        writeReviews()
    }, [])

    return (
        <Flex align={'center'} justify={'center'} className="page-color-inverted-theme">
            <Box id="pr-write" px={{base: 5, md: 5, lg: 8}} sx={{mb: 50}} />
        </Flex>
    )
}

export default WriteReview
