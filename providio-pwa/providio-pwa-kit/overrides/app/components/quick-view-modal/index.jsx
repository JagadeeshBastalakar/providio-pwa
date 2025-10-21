/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import React from 'react'
import {Helmet} from 'react-helmet'
import PropTypes from 'prop-types'
import {
    Modal,
    ModalBody,
    ModalCloseButton,
    ModalContent,
    ModalOverlay
} from '@salesforce/retail-react-app/app/components/shared/ui'
import ProductView from '../product-view'
import {useProductViewModal} from '../../hooks/use-product-view-modal'

/**
 * A Modal that contains Product View
 */
const QuickViewModal = ({product, isOpen, onClose, ...props}) => {
    const quickViewModalData = useProductViewModal(product)
    return (
        <Modal size="4xl" isOpen={isOpen} onClose={onClose}>
            <Helmet>
                <link
                    rel="stylesheet"
                    type="text/css"
                    href="https://cdn.jsdelivr.net/npm/custom-react-inner-image-zoom@3.0.6/lib/InnerImageZoom/styles.css"
                />
            </Helmet>
            <ModalOverlay />
            <ModalContent containerProps={{'data-testid': 'product-view-modal'}}>
                <ModalCloseButton />
                <ModalBody pb={8} bg="white" paddingBottom={6} marginTop={6}>
                    <ProductView
                        showFullLink={true}
                        imageSize="sm"
                        product={quickViewModalData.product}
                        isLoading={quickViewModalData.isFetching}
                        isQuickview={true}
                        onClose={onClose}
                        {...props}
                    />
                </ModalBody>
            </ModalContent>
        </Modal>
    )
}

QuickViewModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onOpen: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired,
    product: PropTypes.object,
    isLoading: PropTypes.bool,
    actionButtons: PropTypes.node,
    onModalClose: PropTypes.func
}

export default QuickViewModal
