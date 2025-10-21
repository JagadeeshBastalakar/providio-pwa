/*
 * Copyright (c) 2023, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

/*
    Hello there! This is a demonstration of how to override a file from the base template.

    It's necessary that the module export interface remain consistent,
    as other files in the base template rely on constants.js, thus we
    import the underlying constants.js, modifies it and re-export it.
*/
import {defineMessage} from 'react-intl'

// Constants used in the used for product searching.
import {
    DEFAULT_LIMIT_VALUES,
    DEFAULT_SEARCH_PARAMS
} from '@salesforce/retail-react-app/app/constants'
DEFAULT_SEARCH_PARAMS.limit = 12
export {DEFAULT_LIMIT_VALUES, DEFAULT_SEARCH_PARAMS}
export const DEFAULT_SKELETON_COUNT = 3
export const PAYMENT_SKELETON_COUNT = 1

export const CUSTOM_HOME_TITLE = '🎉 Hello Extensible React Template!'

// const used for page designer home page
export const PD_HOMEPAGE_ID = 'pwa-homepage'

// Constants
export const PROMO_BANNER_DESKTOP_PAGE_ID = 'instagram-promo-banner-desktop'
export const PROMO_BANNER_MOBILE_PAGE_ID = 'instagram-promo-banner-mobile'

// Countries for Store Locator
export const SUPPORTED_STORE_LOCATOR_COUNTRIES = [
    {
        countryCode: 'US',
        countryName: defineMessage({
            defaultMessage: 'United States',
            id: 'store_locator.dropdown.united_states'
        })
    },
    {
        countryCode: 'CA',
        countryName: defineMessage({
            defaultMessage: 'Canada',
            id: 'store_locator.dropdown.canada'
        })
    }
]

export const No_Saved_Payment = defineMessage({
    defaultMessage: 'No Payment Saved',
    id: 'account_payment.info.no_saved_payment'
})

export const No_Saved_Payment_Text = defineMessage({
    defaultMessage: 'Add a payment for faster checkout',
    id: 'account_payment.info.no_saved_payment_text'
})

export const Add_Payment = defineMessage({
    defaultMessage: 'Add Payment',
    id: 'account_payment.info.add_payment'
})

export const Successfully_Removed_Payment = defineMessage({
    defaultMessage: 'Card Removed Successfully',
    id: 'account_payment.info.payment_removed'
})

export const Error_Removing_Payment = defineMessage({
    defaultMessage: 'Error On Card Removal',
    id: 'account_payment.info.payment_removed-Error'
})

export const Successfully_Attached_Payment = defineMessage({
    id: 'account_payment.info.payment_attached',
    defaultMessage: 'Added Card Successfully'
})

export const Error_Attaching_Payment = defineMessage({
    id: 'account_payment.info.payment_attaching_Error',
    defaultMessage: 'Error While Saving Card'
})

export const Add_New_Payment = defineMessage({
    defaultMessage: 'Add New Payment',
    id: 'add_new_payment.button.add_payment'
})

export const Cancel_New_Card = defineMessage({
    defaultMessage: 'Cancel New Payment',
    id: 'cancel_new_payment.button.cancel_payment'
})

export const successfullyAddedAddress = defineMessage({
    defaultMessage: 'New address saved',
    id: 'account_addresses.info.new_address_saved'
})

export const successfullyUpdatedAddress = defineMessage({
    defaultMessage: 'Address updated',
    id: 'account_addresses.info.address_updated'
})

export const successfullyRemovedAddress = defineMessage({
    defaultMessage: 'Address removed',
    id: 'account_addresses.info.address_removed'
})

export const buyNowShipTo = defineMessage({
    defaultMessage: 'Ship To :',
    id: 'pdp_buynow.info.ship_to'
})

export const payWith = defineMessage({
    defaultMessage: 'Pay With :',
    id: 'pdp_buynow.info.card_details'
})

export const total = defineMessage({
    defaultMessage: 'Total :',
    id: 'pdp_buynow.total'
})

export const privacyPolicies = defineMessage({
    defaultMessage:
        'By Placing your order, you agree to Providio privacy policies and conditions of use',
    id: 'pdp_buynow.privacy_policies'
})

export const butNowProcessError = defineMessage({
    defaultMessage: 'There was an error processing your request',
    id: 'pdp_buynow.process_error'
})

export const defaultFormTitleAriaLabel = defineMessage({
    defaultMessage: 'Address Form',
    id: 'use_address_fields.label.address_form'
})

export const shippingAddressAriaLabel = defineMessage({
    defaultMessage: 'Shipping Address Form',
    id: 'shipping_address.label.shipping_address_form'
})

export const freeLabel = defineMessage({
    defaultMessage: 'Free',
    id: 'checkout_confirmation.label.free'
})

export const GC_ADDED_TO_CART = defineMessage({
    defaultMessage: 'Gift Card added to Cart Successfully',
    id: 'global.success.gc_added_to_cart'
})

export const GC_Creation_Error = defineMessage({
    defaultMessage: 'Error while creating Gift Certificate',
    id: 'global.error.create_gc'
})

export const SFMC_Subscription_Success = defineMessage({
    defaultMessage: 'You have been successfully subscribed',
    id: 'sfmc.suscribed.sucess'
})
export * from '@salesforce/retail-react-app/app/constants'
