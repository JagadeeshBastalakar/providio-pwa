/*
 * Copyright (c) 2023, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

// Provide the sites for your app. Each site includes site id, and its localization configuration.
// You can also provide aliases for your locale. They will be used in place of your locale id when generating paths across the app
module.exports = [
    {
        id: 'RefArch',
        l10n: {
            supportedCurrencies: ['USD', 'GBP', 'EUR', 'CHF', 'CAD'],
            defaultCurrency: 'USD',
            defaultLocale: 'en-US',
            supportedLocales: [
                {id: 'de-AT', preferredCurrency: 'EUR'},
                {id: 'de-BE', preferredCurrency: 'EUR'},
                {id: 'de-CH', preferredCurrency: 'CHF'},
                {id: 'de-DE', preferredCurrency: 'EUR'},
                {id: 'de-LI', preferredCurrency: 'EUR'},
                {id: 'en-AT', preferredCurrency: 'EUR'},
                {id: 'en-AU', preferredCurrency: 'USD'},
                {id: 'en-BE', preferredCurrency: 'EUR'},
                {id: 'en-BG', preferredCurrency: 'EUR'},
                {id: 'en-CA', preferredCurrency: 'CAD'},
                {id: 'en-CH', preferredCurrency: 'CHF'},
                {id: 'en-CY', preferredCurrency: 'EUR'},
                {id: 'en-CZ', preferredCurrency: 'EUR'},
                {id: 'en-DE', preferredCurrency: 'EUR'},
                {id: 'en-DK', preferredCurrency: 'EUR'},
                {id: 'en-EE', preferredCurrency: 'EUR'},
                {id: 'en-ES', preferredCurrency: 'EUR'},
                {id: 'en-FI', preferredCurrency: 'EUR'},
                {id: 'en-FR', preferredCurrency: 'EUR'},
                {id: 'en-GB', preferredCurrency: 'GBP'},
                {id: 'en-GR', preferredCurrency: 'EUR'},
                {id: 'en-HR', preferredCurrency: 'EUR'},
                {id: 'en-HU', preferredCurrency: 'EUR'},
                {id: 'en-IE', preferredCurrency: 'EUR'},
                {id: 'en-IS', preferredCurrency: 'EUR'},
                {id: 'en-IT', preferredCurrency: 'EUR'},
                {id: 'en-LI', preferredCurrency: 'EUR'},
                {id: 'en-LT', preferredCurrency: 'EUR'},
                {id: 'en-LU', preferredCurrency: 'EUR'},
                {id: 'en-LV', preferredCurrency: 'EUR'},
                {id: 'en-MC', preferredCurrency: 'EUR'},
                {id: 'en-MD', preferredCurrency: 'EUR'},
                {id: 'en-MT', preferredCurrency: 'EUR'},
                {id: 'en-NL', preferredCurrency: 'EUR'},
                {id: 'en-NO', preferredCurrency: 'EUR'},
                {id: 'en-NZ', preferredCurrency: 'EUR'},
                {id: 'en-PL', preferredCurrency: 'EUR'},
                {id: 'en-PT', preferredCurrency: 'EUR'},
                {id: 'en-RO', preferredCurrency: 'EUR'},
                {id: 'en-SE', preferredCurrency: 'EUR'},
                {id: 'en-SI', preferredCurrency: 'EUR'},
                {id: 'en-SK', preferredCurrency: 'EUR'},
                {id: 'en-US', preferredCurrency: 'USD'},
                {id: 'fr-BE', preferredCurrency: 'EUR'},
                {id: 'fr-CH', preferredCurrency: 'CHF'},
                {id: 'fr-FR', preferredCurrency: 'EUR'},
                {id: 'fr-LU', preferredCurrency: 'EUR'},
                {id: 'fr-MC', preferredCurrency: 'EUR'}
            ]
        }
    }
]
