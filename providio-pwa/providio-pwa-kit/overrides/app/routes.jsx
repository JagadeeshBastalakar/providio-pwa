/*
 * Copyright (c) 2023, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import React from 'react'
import loadable from '@loadable/component'
import {getConfig} from '@salesforce/pwa-kit-runtime/utils/ssr-config'

// Components
import {Skeleton} from '@salesforce/retail-react-app/app/components/shared/ui'
import {configureRoutes} from '@salesforce/retail-react-app/app/utils/routes-utils'
// Constants
import {
    PASSWORDLESS_LOGIN_LANDING_PATH,
    RESET_PASSWORD_LANDING_PATH
} from '@salesforce/retail-react-app/app/constants'
import {routes as _routes} from '@salesforce/retail-react-app/app/routes'

// adyen
import '@adyen/adyen-salesforce-pwa/dist/app/adyen.css'

const fallback = <Skeleton height="75vh" width="100%" />
const socialRedirectURI = getConfig()?.app?.login?.social?.redirectURI

// Create your pages here and add them to the routes array
// Use loadable to split code into smaller js chunks
const Home = loadable(() => import('./pages/home'), {fallback})
const MyNewRoute = loadable(() => import('./pages/my-new-route'))
const ProductList = loadable(() => import('./pages/product-list'), {fallback})
const Cart = loadable(() => import('./pages/cart'), {fallback})
const Checkout = loadable(() => import('./pages/checkout'), {fallback})

const ContentAsset = loadable(() => import('./pages/content-detail/content-asset'), {fallback})
const FormatedContentAsset = loadable(() => import('./pages/content-detail/formated-content-asset'))
const DefaultCheckoutConfirmation = loadable(() => import('./pages/checkout/confirmation'), {
    fallback
})
const SocialLoginRedirect = loadable(
    () => import('@salesforce/retail-react-app/app/pages/social-login-redirect'),
    {fallback}
)

const Account = loadable(() => import('./pages/account'), {fallback})
const WriteReview = loadable(() => import('./pages/write-a-review'), {fallback})
//page designer page
const ProductDetail = loadable(() => import('./pages/product-detail'), {fallback})
const Registration = loadable(() => import('./pages/registration'), {
    fallback
})
const ResetPassword = loadable(
    () => import('@salesforce/retail-react-app/app/pages/reset-password'),
    {fallback}
)
const Login = loadable(() => import('@salesforce/retail-react-app/app/pages/login'), {fallback})

// stripe
const StripeCheckout = loadable(() => import('./pages/checkout/stripe'), {
    fallback: fallback
})
const StripePaymentConfirm = loadable(
    () => import('./pages/checkout/stripe/stripe-payment-confirm'),
    {
        fallback: fallback
    }
)
const PaypalPaymentConfirm = loadable(() =>
    import('./pages/checkout/paypal/paypal-payment-confirm')
)
// Adyen
const AdyenCheckout = loadable(() => import('./pages/checkout/adyen'), {
    fallback: fallback
})
const AdyenCheckoutRedirect = loadable(() => import('./pages/checkout/adyen/redirect'), {
    fallback: fallback
})
const AdyenCheckoutError = loadable(() => import('./pages/checkout/adyen/error'), {
    fallback: fallback
})
const AdyenCheckoutConfirmation = loadable(() => import('./pages/checkout/adyen/confirmation'), {
    fallback
})
// Gift-Certificate
const GiftCertificate = loadable(() => import('./pages/gift-certificate'), {
    fallback
})
const GuestWishlist = loadable(() => import('./pages/guest/wishlist'), {
    fallback
})

// Guest order lookup
const GuestOrderDetail = loadable(() => import('./pages/guest-order/order-detail'))
const GuestOrder = loadable(() => import('./components/guest-order'))

const routes = [
    {
        path: '/',
        component: Home,
        exact: true
    },
    {
        path: '/guest/order-lookup',
        component: GuestOrder
    },
    {
        path: '/guest/order/:orderNo',
        component: GuestOrderDetail
    },
    {
        path: socialRedirectURI || '/social-callback',
        component: SocialLoginRedirect,
        exact: true
    },
    {
        path: '/my-new-route',
        component: MyNewRoute
    },
    {
        path: '/product/:productId',
        component: ProductDetail
    },
    {
        path: '/write-a-review',
        component: WriteReview
    },
    {
        path: '/search',
        component: ProductList
    },
    {
        path: '/category/:categoryId',
        component: ProductList
    },
    {
        path: '/guest/wishlist',
        component: GuestWishlist
    },
    {
        path: '/cart',
        component: Cart,
        exact: true
    },
    {
        path: '/checkout',
        component: Checkout,
        exact: true
    },
    {
        path: '/content/:id',
        component: ContentAsset
    },
    {
        path: '/content/:id',
        component: FormatedContentAsset
    },
    {
        path: '/checkout/stripe',
        component: StripeCheckout,
        exact: true
    },
    {
        path: '/checkout/stripe-confirm',
        component: StripePaymentConfirm,
        exact: true
    },
    {
        path: '/checkout/paypal-confirm',
        component: PaypalPaymentConfirm,
        exact: true
    },
    {
        path: '/checkout/adyen',
        component: AdyenCheckout,
        exact: true
    },
    {
        path: '/checkout/adyen/redirect',
        component: AdyenCheckoutRedirect
    },
    {
        path: '/checkout/error',
        component: AdyenCheckoutError
    },
    {
        path: '/checkout/confirmation/:orderNo',
        component: AdyenCheckoutConfirmation
    },
    {
        path: '/confirmation/:orderNo',
        component: DefaultCheckoutConfirmation
    },
    {
        path: '/registration',
        component: Registration,
        exact: true
    },
    {
        path: '/reset-password',
        component: ResetPassword,
        exact: true
    },
    {
        path: RESET_PASSWORD_LANDING_PATH,
        component: ResetPassword,
        exact: true
    },
    {
        path: PASSWORDLESS_LOGIN_LANDING_PATH,
        component: Login,
        exact: true
    },
    {
        path: '/account',
        component: Account
    },
    {
        path: socialRedirectURI || '/social-callback',
        component: SocialLoginRedirect,
        exact: true
    },
    {
        path: '/gift-certificate',
        component: GiftCertificate,
        exact: true
    },
    ..._routes
]

export default () => {
    const config = getConfig()
    return configureRoutes(routes, config, {
        ignoredRoutes: ['/callback', '*']
    })
}
