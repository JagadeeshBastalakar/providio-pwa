/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React, {useState, useEffect} from 'react'
import {nanoid} from 'nanoid'
import {defineMessage, useIntl} from 'react-intl'
import {useCheckout} from '../util/checkout-context'
import {
    ToggleCard,
    ToggleCardEdit,
    ToggleCardSummary
} from '@salesforce/retail-react-app/app/components/toggle-card'
import ShippingAddressSelection from './shipping-address-selection'
import AddressDisplay from '../../../components/address-display'
import {
    useShopperCustomersMutation,
    useShopperBasketsMutation
} from '@salesforce/commerce-sdk-react'
import {useCurrentCustomer} from '@salesforce/retail-react-app/app/hooks/use-current-customer'
import {useCurrentBasket} from '../../../hooks/use-current-basket'
import {updateFieldsWithGoogleAddSuggestions} from '../../../utils/google-sevices-utils'
import {shippingAddressAriaLabel} from '../../../constants'

const submitButtonMessage = defineMessage({
    defaultMessage: 'Continue to Shipping Method',
    id: 'shipping_address.button.continue_to_shipping'
})

function isValidCountry(shippingAddress, goToStep, STEPS) {
    const countryObject = JSON.parse(localStorage.getItem('selectedCountryRegionLanguage'))
    if (shippingAddress && countryObject) {
        if (shippingAddress.countryCode === countryObject?.country?.value) {
            return shippingAddress
        } else {
            goToStep(STEPS.SHIPPING_ADDRESS)
        }
    } else {
        return shippingAddress
    }
}

export default function ShippingAddress() {
    const {formatMessage} = useIntl()
    const [isLoading, setIsLoading] = useState()
    const {data: customer} = useCurrentCustomer()
    const {data: basket, refetch} = useCurrentBasket()
    const {step, STEPS, goToStep, goToNextStep} = useCheckout()
    const shippingAddress = basket?.shipments && basket?.shipments[0]?.shippingAddress
    const selectedShippingAddress = isValidCountry(shippingAddress, goToStep, STEPS)
    const createCustomerAddress = useShopperCustomersMutation('createCustomerAddress')
    const updateCustomerAddress = useShopperCustomersMutation('updateCustomerAddress')
    const updateShippingAddressForShipment = useShopperBasketsMutation(
        'updateShippingAddressForShipment'
    )

    const submitAndContinue = async (address) => {
        setIsLoading(true)
        const {
            addressId,
            address1,
            city,
            countryCode,
            firstName,
            lastName,
            phone,
            postalCode,
            stateCode
        } = address

        /**
         * Update Form fields based on Google Address Suggestion
         * @param address - address(Shipping or Billing)
         */
        if (customer.isGuest || (customer.isRegistered && customer?.addresses?.length === 0)) {
            updateFieldsWithGoogleAddSuggestions(address)
        }

        await updateShippingAddressForShipment.mutateAsync({
            parameters: {
                basketId: basket.basketId,
                shipmentId: 'me',
                useAsBilling: false
            },
            body: {
                address1,
                city,
                countryCode,
                firstName,
                lastName,
                phone,
                postalCode,
                stateCode
            }
        })

        if (customer.isRegistered && !addressId) {
            if (!customer?.addresses) {
                const body = {
                    address1,
                    city,
                    countryCode,
                    firstName,
                    lastName,
                    phone,
                    postalCode,
                    stateCode,
                    addressId: nanoid()
                }

                await createCustomerAddress.mutateAsync({
                    body,
                    parameters: {customerId: customer.customerId}
                })
            } else {
                const body = {
                    ...address,
                    addressId: nanoid()
                }

                await createCustomerAddress.mutateAsync({
                    body,
                    parameters: {customerId: customer.customerId}
                })
            }
        }

        customer?.addresses?.map((savedAddress) => {
            // Check if the customer is registered and if the addressId matches
            if (customer.isRegistered && savedAddress?.addressId === addressId) {
                updateCustomerAddress.mutateAsync({
                    body: address,
                    parameters: {
                        customerId: customer.customerId,
                        addressName: addressId
                    }
                })
            } else {
                savedAddress.preferred = false
            }
        })

        goToNextStep()
        setIsLoading(false)
    }

    useEffect(() => {
        if (sessionStorage.getItem('isMergeBasket') === 'true') {
            const fetchBasket = async () => {
                await refetch()
            }
            fetchBasket()
            sessionStorage.removeItem('isMergeBasket')
        }
    }, [refetch])

    return (
        <ToggleCard
            id="step-1"
            title={formatMessage({
                defaultMessage: 'Shipping Address',
                id: 'shipping_address.title.shipping_address'
            })}
            editing={step === STEPS.SHIPPING_ADDRESS}
            isLoading={isLoading}
            disabled={step === STEPS.CONTACT_INFO && !selectedShippingAddress}
            onEdit={() => goToStep(STEPS.SHIPPING_ADDRESS)}
            editLabel={formatMessage({
                defaultMessage: 'Edit Shipping Address',
                id: 'toggle_card.action.editShippingAddress'
            })}
        >
            <ToggleCardEdit>
                <ShippingAddressSelection
                    selectedAddress={selectedShippingAddress}
                    submitButtonLabel={submitButtonMessage}
                    onSubmit={submitAndContinue}
                    formTitleAriaLabel={shippingAddressAriaLabel}
                />
            </ToggleCardEdit>
            {selectedShippingAddress && (
                <ToggleCardSummary>
                    <AddressDisplay address={selectedShippingAddress} />
                </ToggleCardSummary>
            )}
        </ToggleCard>
    )
}
