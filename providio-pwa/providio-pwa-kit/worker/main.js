/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

/* global workbox, DEBUG */
/* istanbul ignore file */
/**
 * This is your project's Service Worker. For information on customizing your
 * Service Worker, see:
 *
 *  - https://developers.google.com/web/fundamentals/primers/service-workers/
 *  - https://developers.google.com/web/tools/workbox/
 */

self.importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.5.4/workbox-sw.js')

workbox.setConfig({debug: DEBUG})

// actiavte the service worker immediately
self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim())
})

// Never cache dev-server internals.
workbox.routing.registerRoute(
    /^http:\/\/localhost:3000\/__mrt/,
    new workbox.strategies.NetworkOnly()
)

// Cache localhost:3000
workbox.routing.registerRoute(/^http:\/\/localhost:3000/, new workbox.strategies.NetworkFirst())

// Cache providio-ci.mobify-storefront.com
workbox.routing.registerRoute(
    /^https:\/\/(.+\.)?mobify-storefront\.com/,
    new workbox.strategies.NetworkFirst({
        cacheName: 'providio-cache',
        plugins: [
            new workbox.expiration.ExpirationPlugin({
                maxEntries: 100,
                maxAgeSeconds: 30 * 24 * 60 * 60 // 30 Days
            })
        ]
    })
)

// Cache images
workbox.routing.registerRoute(
    /^https:\/\/[\w-]+\.dx\.commercecloud\.salesforce\.com\/on\/demandware\.static\/.*\.(?:png|jpg|jpeg|svg|gif|webp)$/,
    new workbox.strategies.StaleWhileRevalidate({
        cacheName: 'image-cache',
        plugins: [
            new workbox.expiration.ExpirationPlugin({
                maxEntries: 100,
                maxAgeSeconds: 30 * 24 * 60 * 60
            }),
            new workbox.cacheableResponse.CacheableResponsePlugin({
                statuses: [0, 200]
            })
        ]
    })
)

// Cache static assets
workbox.routing.registerRoute(
    /\.(?:css|js|woff2|woff|ttf|otf|json)$/,
    new workbox.strategies.StaleWhileRevalidate({
        cacheName: 'static-assets',
        plugins: [
            new workbox.expiration.ExpirationPlugin({
                maxEntries: 50,
                maxAgeSeconds: 30 * 24 * 60 * 60
            })
        ]
    })
)
