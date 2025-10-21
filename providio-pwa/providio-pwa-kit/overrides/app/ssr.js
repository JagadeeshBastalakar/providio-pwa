/*
 * Copyright (c) 2023, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
'use strict'

import crypto from 'crypto'
import path from 'path'
import helmet from 'helmet'
import {createRemoteJWKSet as joseCreateRemoteJWKSet, jwtVerify, decodeJwt} from 'jose'
import {getRuntime} from '@salesforce/pwa-kit-runtime/ssr/server/express'
import {defaultPwaKitSecurityHeaders} from '@salesforce/pwa-kit-runtime/utils/middleware'
import {getConfig} from '@salesforce/pwa-kit-runtime/utils/ssr-config'
import bodyParser from 'body-parser'
import dotenv from 'dotenv'
dotenv.config()

// custom components
import getpowerreviewAPIKeys from './custom-api/reviews/power-review/ssr/apiKeys'
import paypalAPIKeys from './custom-api/payment-methods/paypal/ssr/apiKeys'
import getAdminOauthToken from './custom-api/preferences/hooks/get-admin-oauth-token'
// adyen
import {
    registerAdyenEndpoints,
    authenticate,
    parseNotification,
    validateHmac
} from '@adyen/adyen-salesforce-pwa/dist/ssr/index.js'
import adyenWebHookHandler from './custom-api/payment-methods/adyen/ssr/adyen-web-hook-handler'
// stripe
import {registerStripeEndpoints} from '../app/custom-api/payment-methods/stripe/ssr/stripe-endpoints'
import stripeWebhook from '../app/custom-api/payment-methods/stripe/ssr/stripe-webhook'
// base endpoints
import {registerShopperEndpoints} from './custom-api/base/ssr/register-shopper-endpoints'
import updateOrderStatus from './custom-api/order/ssr/update-order-status'
import getContentAsset from './custom-api/content-asset/ssr/get-content-asset'
import getContentSlot from './custom-api/content-slot/ssr/get-content-slot'
import getCustomObject from './custom-api/custom-object/ssr/get-custom-object'
import storefrontPasswordProtection from './custom-api/base/ssr/storefront-password-protection'
// gift certificate endpoints
import {registerGiftCertificateEndpoints} from './custom-api/gift-certificate/ssr/register-giftCertificate-endpoints'
// Sfmc
import {registerSfmcEndPoints} from './custom-api/sfmc/ssr/register-sfmc-endpoints'
import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'

const config = getConfig()

const options = {
    // The build directory (an absolute path)
    buildDir: path.resolve(process.cwd(), 'build'),

    // The cache time for SSR'd pages (defaults to 600 seconds)
    defaultCacheTimeSeconds: 600,

    // The contents of the config file for the current environment
    mobify: config,

    // The port that the local dev server listens on
    port: 3000,

    // add localAllowCookies option
    localAllowCookies: true,

    // The protocol on which the development Express app listens.
    // Note that http://localhost is treated as a secure context for development,
    // except by Safari.
    protocol: 'http',

    // Option for whether to set up a special endpoint for handling
    // private SLAS clients
    // Set this to false if using a SLAS public client
    // When setting this to true, make sure to also set the PWA_KIT_SLAS_CLIENT_SECRET
    // environment variable as this endpoint will return HTTP 501 if it is not set
    useSLASPrivateClient: true,

    // If this is enabled, any HTTP header that has a non ASCII value will be URI encoded
    // If there any HTTP headers that have been encoded, an additional header will be
    // passed, `x-encoded-headers`, containing a comma separated list
    // of the keys of headers that have been encoded
    // There may be a slight performance loss with requests/responses with large number
    // of headers as we loop through all the headers to verify ASCII vs non ASCII
    encodeNonAsciiHttpHeaders: true
}

const runtime = getRuntime()

/**
 * Tokens are valid for 20 minutes. We store it at the top level scope to reuse
 * it during the lambda invocation. We'll refresh it after 15 minutes.
 */
let marketingCloudToken = ''
let marketingCloudTokenExpiration = new Date()

/**
 * Generates a unique ID for the email message.
 *
 * @return {string} A unique ID for the email message.
 */
function generateUniqueId() {
    return crypto.randomBytes(16).toString('hex')
}

/**
 * Sends an email to a specified contact using the Marketing Cloud API. The template email must have a
 * `%%magic-link%%` personalization string inserted.
 * https://help.salesforce.com/s/articleView?id=mktg.mc_es_personalization_strings.htm&type=5
 *
 * @param {string} email - The email address of the contact to whom the email will be sent.
 * @param {string} templateId - The ID of the email template to be used for the email.
 * @param {string} magicLink - The magic link to be included in the email.
 *
 * @return {Promise<object>} A promise that resolves to the response object received from the Marketing Cloud API.
 */
async function sendMarketingCloudEmail(emailId, marketingCloudConfig) {
    // Refresh token if expired
    if (new Date() > marketingCloudTokenExpiration) {
        const {clientId, clientSecret, subdomain} = marketingCloudConfig
        const tokenUrl = `https://${subdomain}.auth.marketingcloudapis.com/v2/token`
        const tokenResponse = await fetch(tokenUrl, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                grant_type: 'client_credentials',
                client_id: clientId,
                client_secret: clientSecret
            })
        })

        if (!tokenResponse.ok)
            throw new Error(
                'Failed to fetch Marketing Cloud access token. Check your Marketing Cloud credentials and try again.'
            )

        const {access_token} = await tokenResponse.json()
        marketingCloudToken = access_token
        // Set expiration to 15 mins
        marketingCloudTokenExpiration = new Date(Date.now() + 15 * 60 * 1000)
    }

    // Send the email
    const emailUrl = `https://${
        marketingCloudConfig.subdomain
    }.rest.marketingcloudapis.com/messaging/v1/email/messages/${generateUniqueId()}`
    const emailResponse = await fetch(emailUrl, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${marketingCloudToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            definitionKey: marketingCloudConfig.templateId,
            recipient: {
                contactKey: emailId,
                to: emailId,
                attributes: {'magic-link': marketingCloudConfig.magicLink}
            }
        })
    })

    if (!emailResponse.ok) throw new Error('Failed to send email to Marketing Cloud')

    return await emailResponse.json()
}

/**
 * Generates a unique ID, constructs an email message URL, and sends the email to the specified contact
 * using the Marketing Cloud API.
 *
 * @param {string} email - The email address of the contact to whom the email will be sent.
 * @param {string} templateId - The ID of the email template to be used for the email.
 * @param {string} magicLink - The magic link to be included in the email.
 *
 * @return {Promise<object>} A promise that resolves to the response object received from the Marketing Cloud API.
 */
export async function emailLink(emailId, templateId, magicLink) {
    if (!process.env.MARKETING_CLOUD_CLIENT_ID) {
        console.warn('MARKETING_CLOUD_CLIENT_ID is not set in the environment variables.')
    }

    if (!process.env.MARKETING_CLOUD_CLIENT_SECRET) {
        console.warn(' MARKETING_CLOUD_CLIENT_SECRET is not set in the environment variables.')
    }

    if (!process.env.MARKETING_CLOUD_SUBDOMAIN) {
        console.warn('MARKETING_CLOUD_SUBDOMAIN is not set in the environment variables.')
    }

    const marketingCloudConfig = {
        clientId: process.env.MARKETING_CLOUD_CLIENT_ID,
        clientSecret: process.env.MARKETING_CLOUD_CLIENT_SECRET,
        magicLink: magicLink,
        subdomain: process.env.MARKETING_CLOUD_SUBDOMAIN,
        templateId: templateId
    }
    return await sendMarketingCloudEmail(emailId, marketingCloudConfig)
}

// Reusable function to handle sending a magic link email.
// By default, this implementation uses Marketing Cloud.
async function sendMagicLinkEmail(req, res, landingPath, emailTemplate, redirectUrl) {
    // Extract the base URL from the request
    const base = req.protocol + '://' + req.get('host')

    // Extract the email_id and token from the request body
    const {email_id, token} = req.body

    // Construct the magic link URL
    let magicLink = `${base}${landingPath}?token=${encodeURIComponent(token)}`
    if (landingPath === config.app.login?.resetPassword?.landingPath) {
        // Add email query parameter for reset password flow
        magicLink += `&email=${encodeURIComponent(email_id)}`
    }
    if (landingPath === config.app.login?.passwordless?.landingPath && redirectUrl) {
        magicLink += `&redirect_url=${encodeURIComponent(redirectUrl)}`
    }

    // Call the emailLink function to send an email with the magic link using Marketing Cloud
    const emailLinkResponse = await emailLink(email_id, emailTemplate, magicLink)

    // Send the response
    res.send(emailLinkResponse)
}

const CLAIM = {
    ISSUER: 'iss'
}

const DELIMITER = {
    ISSUER: '/'
}

const throwSlasTokenValidationError = (message, code) => {
    throw new Error(`SLAS Token Validation Error: ${message}`, code)
}

export const createRemoteJWKSet = (tenantId) => {
    const appOrigin = getAppOrigin()
    const {app: appConfig} = getConfig()
    const shortCode = appConfig.commerceAPI.parameters.shortCode
    const configTenantId = appConfig.commerceAPI.parameters.organizationId.replace(/^f_ecom_/, '')
    if (tenantId !== configTenantId) {
        throw new Error(
            `The tenant ID in your PWA Kit configuration ("${configTenantId}") does not match the tenant ID in the SLAS callback token ("${tenantId}").`
        )
    }
    const JWKS_URI = `${appOrigin}/${shortCode}/${tenantId}/oauth2/jwks`
    return joseCreateRemoteJWKSet(new URL(JWKS_URI))
}

export const validateSlasCallbackToken = async (token) => {
    const payload = decodeJwt(token)
    const subClaim = payload[CLAIM.ISSUER]
    const tokens = subClaim.split(DELIMITER.ISSUER)
    const tenantId = tokens[2]
    try {
        const jwks = createRemoteJWKSet(tenantId)
        const {payload} = await jwtVerify(token, jwks, {})
        return payload
    } catch (error) {
        throwSlasTokenValidationError(error.message, 401)
    }
}

const tenantIdRegExp = /^[a-zA-Z]{4}_([0-9]{3}|s[0-9]{2}|stg|dev|prd)$/
const shortCodeRegExp = /^[a-zA-Z0-9-]+$/

/**
 *  Handles JWKS (JSON Web Key Set) caching the JWKS response for 2 weeks.
 *
 * @param {object} req Express request object.
 * @param {object} res Express response object.
 * @param {object} options Options for fetching B2C Commerce API JWKS.
 * @param {string} options.shortCode - The Short Code assigned to the realm.
 * @param {string} options.tenantId - The Tenant ID for the ECOM instance.
 * @returns {Promise<*>} Promise with the JWKS data.
 */
export async function jwksCaching(req, res, options) {
    const {shortCode, tenantId} = options

    const isValidRequest = tenantIdRegExp.test(tenantId) && shortCodeRegExp.test(shortCode)
    if (!isValidRequest)
        return res
            .status(400)
            .json({error: 'Bad request parameters: Tenant ID or short code is invalid.'})
    try {
        const JWKS_URI = `https://${shortCode}.api.commercecloud.salesforce.com/shopper/auth/v1/organizations/f_ecom_${tenantId}/oauth2/jwks`
        const response = await fetch(JWKS_URI)

        if (!response.ok) {
            throw new Error('Request failed with status: ' + response.status)
        }

        // JWKS rotate every 30 days. For now, cache response for 14 days so that
        // fetches only need to happen twice a month
        res.set('Cache-Control', 'public, max-age=1209600, stale-while-revalidate=86400')

        return res.json(await response.json())
    } catch (error) {
        res.status(400).json({error: `Error while fetching data: ${error.message}`})
    }
}

const {handler} = runtime.createHandler(options, (app) => {
    // Set default HTTP security headers required by PWA Kit
    app.use(defaultPwaKitSecurityHeaders)
    // Set custom HTTP security headers
    app.use(
        helmet({
            contentSecurityPolicy: {
                useDefaults: true,
                directives: {
                    'img-src': [
                        "'self'",
                        '*.commercecloud.salesforce.com',
                        '*.powerreviews.com',
                        'res.cloudinary.com',
                        '*.maps.googleapis.com',
                        'maps.gstatic.com',
                        '*.googletagmanager.com',
                        '*.google-analytics.com',
                        '*.adyen.com',
                        'https://*.gstatic.com',
                        'https://www.paypalobjects.com'
                    ],
                    'script-src': [
                        "'self'",
                        "'unsafe-eval'",
                        "'unsafe-inline'",
                        '*.powerreviews.com',
                        'storage.googleapis.com',
                        'mpsnare.iesnare.com',
                        'api.cquotient.com',
                        'js.stripe.com',
                        'vimeo.com',
                        '*.vimeo.com',
                        'youtube.com',
                        '*.youtube.com',
                        'maps.googleapis.com',
                        '*.googletagmanager.com',
                        '*.google-analytics.com',
                        'https://pay.google.com/gp/p/js/pay.js',
                        '*.marketingcloudapis.com',
                        '*.auth.marketingcloudapis.com',
                        'https://www.sandbox.paypal.com',
                        'https://www.paypal.com'
                    ],
                    'connect-src': [
                        "'self'",
                        '*.commercecloud.salesforce.com',
                        '*.powerreviews.com',
                        'api.cquotient.com',
                        '*.c360a.salesforce.com',
                        'js.stripe.com',
                        'vimeo.com',
                        '*.vimeo.com',
                        'youtube.com',
                        '*.youtube.com',
                        'maps.googleapis.com',
                        '*.googletagmanager.com',
                        '*.google-analytics.com',
                        '*.adyen.com',
                        'https://www.google.com/pay',
                        '*.marketingcloudapis.com',
                        '*.auth.marketingcloudapis.com',
                        'https://www.sandbox.paypal.com',
                        'https://www.paypal.com'
                    ],
                    'default-src': [
                        'api.cquotient.com',
                        'js.stripe.com',
                        'vimeo.com',
                        '*.vimeo.com',
                        'youtube.com',
                        '*.youtube.com',
                        '*.marketingcloudapis.com',
                        '*.auth.marketingcloudapis.com'
                    ],
                    'frame-src': [
                        "'self'",
                        'api.cquotient.com',
                        'js.stripe.com',
                        'vimeo.com',
                        '*.vimeo.com',
                        'youtube.com',
                        '*.youtube.com',
                        '*.adyen.com',
                        '*.google.com',
                        'https://www.sandbox.paypal.com',
                        'https://www.paypal.com'
                    ],
                    'manifest-src': [
                        "'self'",
                        'js.stripe.com',
                        'vimeo.com',
                        '*.vimeo.com',
                        'youtube.com',
                        '*.youtube.com',
                        'https://www.google.com/pay'
                    ],
                    'script-src-attr': ["'self'", "'unsafe-eval'", "'unsafe-inline'"]
                }
            },
            crossOriginOpenerPolicy: {policy: 'same-origin-allow-popups'}
        })
    )

    // stripe webhook
    app.post('/webhook', bodyParser.raw({type: 'application/json'}), async (req, res) => {
        await stripeWebhook(req, res)
    })

    // Middleware to parse JSON bodies
    app.use(bodyParser.json())
    app.use(
        bodyParser.urlencoded({
            extended: true
        })
    )

    // Middleware for storefront password protection
    app.use(storefrontPasswordProtection)

    // Fetch Content Asset
    app.get('/fetch-content-asset', async (req, res) => {
        getContentAsset(req, res)
    })

    // Fetch Content Slot
    app.get('/fetch-content-slot', async (req, res) => {
        getContentSlot(req, res)
    })

    // Fetch Custom Objects
    app.post('/fetch-custom-objects', async (req, res) => {
        getCustomObject(req, res)
    })

    // Fetch powerreview credentials
    app.post('/powerreview-api-keys', async (req, res) => {
        try {
            res.set('Cache-Control', `max-age=84600`)
            const powerreviewAPIKeysResults = await getpowerreviewAPIKeys()
            res.status(200).send({
                powerReviewApiKey: powerreviewAPIKeysResults.powerReviewApiKey,
                merchantGroupID: powerreviewAPIKeysResults.merchantGroupID,
                merchantID: powerreviewAPIKeysResults.merchantID
            })
        } catch (error) {
            res.status(500).send(error)
        }
    })

    // Fetch PayPal credentials
    app.post('/paypal-api-keys', async (req, res) => {
        try {
            res.set('Cache-Control', `max-age=84600`)
            const paypalCredits = await paypalAPIKeys()
            res.status(200).send({
                clientID: paypalCredits.clientID
            })
        } catch (error) {
            res.status(500).send(error)
        }
    })

    // admin token, it will be used for admin endpoints
    app.post('/get-admin-token', async (req, res) => {
        getAdminOauthToken(req, res)
    })

    // base api call
    registerShopperEndpoints(app)

    // stripe endpoints
    registerStripeEndpoints(app)

    // gift certificate endpoints
    registerGiftCertificateEndpoints(app)

    // SFMC Endpoints
    registerSfmcEndPoints(app)

    // order status update endpoint
    app.put('/update-order-status', async (req, res) => {
        updateOrderStatus(req, res)
    })

    // apple pay domain validation
    app.get(
        '/.well-known/apple-developer-merchantid-domain-association',
        runtime.serveStaticFile('static/.well-known/apple-developer-merchantid-domain-association')
    )
    // adyen auth, hmack and webhook execution
    const overrides = {
        webhook: [authenticate, validateHmac, parseNotification, adyenWebHookHandler]
    }
    registerAdyenEndpoints(app, runtime, overrides)

    // Handle the redirect from SLAS as to avoid error
    app.get('/callback?*', (req, res) => {
        // This endpoint does nothing and is not expected to change
        // Thus we cache it for a year to maximize performance
        res.set('Cache-Control', `max-age=31536000`)
        res.send()
    })

    app.get('/:shortCode/:tenantId/oauth2/jwks', (req, res) => {
        jwksCaching(req, res, {shortCode: req.params.shortCode, tenantId: req.params.tenantId})
    })

    // Handles the passwordless login callback route. SLAS makes a POST request to this
    // endpoint sending the email address and passwordless token. Then this endpoint calls
    // the sendMagicLinkEmail function to send an email with the passwordless login magic link.
    // https://developer.salesforce.com/docs/commerce/commerce-api/guide/slas-passwordless-login.html#receive-the-callback
    const passwordlessLoginCallback =
        process.env.PASSWORDLESS_LOGIN_CALLBACK || '/passwordless-login-callback'
    app.post(passwordlessLoginCallback, (req, res) => {
        const slasCallbackToken = req.headers['x-slas-callback-token']
        const redirectUrl = req.query.redirectUrl
        validateSlasCallbackToken(slasCallbackToken).then(() => {
            sendMagicLinkEmail(
                req,
                res,
                config.app.login?.passwordless?.landingPath,
                process.env.MARKETING_CLOUD_PASSWORDLESS_LOGIN_TEMPLATE,
                redirectUrl
            )
        })
    })

    // Handles the reset password callback route. SLAS makes a POST request to this
    // endpoint sending the email address and reset password token. Then this endpoint calls
    // the sendMagicLinkEmail function to send an email with the reset password magic link.
    // https://developer.salesforce.com/docs/commerce/commerce-api/guide/slas-password-reset.html#slas-password-reset-flow
    const resetPasswordCallback = process.env.RESET_PASSWORD_CALLBACK || '/reset-password-callback'
    app.post(resetPasswordCallback, (req, res) => {
        const slasCallbackToken = req.headers['x-slas-callback-token']
        validateSlasCallbackToken(slasCallbackToken).then(() => {
            sendMagicLinkEmail(
                req,
                res,
                config.app.login?.resetPassword?.landingPath,
                process.env.MARKETING_CLOUD_RESET_PASSWORD_TEMPLATE
            )
        })
    })

    app.get('/robots.txt', runtime.serveStaticFile('static/robots.txt'))
    app.get('/favicon.ico', runtime.serveStaticFile('static/ico/favicon.ico'))

    app.get('/worker.js(.map)?', runtime.serveServiceWorker)
    app.get('*', runtime.render)
})
// SSR requires that we export a single handler function called 'get', that
// supports AWS use of the server that we created above.
export const get = handler
