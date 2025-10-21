import React from 'react'
import PropTypes from 'prop-types'
import {
    Stack,
    Accordion,
    AccordionItem,
    AccordionPanel
} from '@salesforce/retail-react-app/app/components/shared/ui'

/* Currently Reviews has not impleted
 * Hence static text 'Coming Soon' display
 *
 */

const ReviewsAccordion = () => {
    return (
        <Stack direction="column" spacing={[0, 0, 0, 16]}>
            <Accordion allowMultiple flex={[1, 1, 1, 5]} mt={'10'} defaultIndex={0}>
                {/* Reviews */}
                <AccordionItem border={'0'}>
                    <AccordionPanel mb={6} mt={4}>
                        <div className="pr-custom-review-display">
                            <div id="pr-reviewdisplay"></div>
                        </div>
                    </AccordionPanel>
                </AccordionItem>
            </Accordion>
        </Stack>
    )
}

ReviewsAccordion.propTypes = {
    product: PropTypes.object
}

export default ReviewsAccordion
