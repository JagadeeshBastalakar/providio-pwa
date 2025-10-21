/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React, {forwardRef, useContext} from 'react'
import {defineMessage, IntlContext} from 'react-intl'
import PropTypes from 'prop-types'
import {Icon, useTheme} from '@salesforce/retail-react-app/app/components/shared/ui'

// Our own SVG imports. These will be extracted to a single sprite sheet by the
// svg-sprite-loader webpack plugin at build time and injected in the <body> tag
// during SSR.
// NOTE: Another solution would be to use `require-context.macro` package to accomplish
// importing icon svg's.
import '@salesforce/retail-react-app/app/assets/svg/alert.svg'
import '@salesforce/retail-react-app/app/assets/svg/account.svg'
import '@salesforce/retail-react-app/app/assets/svg/alert.svg'
import '@salesforce/retail-react-app/app/assets/svg/apple.svg'
import '@salesforce/retail-react-app/app/assets/svg/basket.svg'
import '@salesforce/retail-react-app/app/assets/svg/check.svg'
import '@salesforce/retail-react-app/app/assets/svg/check-circle.svg'
import '@salesforce/retail-react-app/app/assets/svg/chevron-up.svg'
import '@salesforce/retail-react-app/app/assets/svg/chevron-down.svg'
import '@salesforce/retail-react-app/app/assets/svg/chevron-right.svg'
import '@salesforce/retail-react-app/app/assets/svg/chevron-left.svg'
import '@salesforce/retail-react-app/app/assets/svg/chevron-right.svg'
import '@salesforce/retail-react-app/app/assets/svg/chevron-up.svg'
import '@salesforce/retail-react-app/app/assets/svg/dashboard.svg'
import '@salesforce/retail-react-app/app/assets/svg/figma-logo.svg'
import '@salesforce/retail-react-app/app/assets/svg/filter.svg'
import '@salesforce/retail-react-app/app/assets/svg/file.svg'
import '@salesforce/retail-react-app/app/assets/svg/github-logo.svg'
import '@salesforce/retail-react-app/app/assets/svg/google.svg'
import '@salesforce/retail-react-app/app/assets/svg/hamburger.svg'
import '@salesforce/retail-react-app/app/assets/svg/info.svg'
import '@salesforce/retail-react-app/app/assets/svg/social-facebook.svg'
import '@salesforce/retail-react-app/app/assets/svg/social-instagram.svg'
import '@salesforce/retail-react-app/app/assets/svg/social-twitter.svg'
import '@salesforce/retail-react-app/app/assets/svg/social-youtube.svg'
import '@salesforce/retail-react-app/app/assets/svg/like.svg'
import '@salesforce/retail-react-app/app/assets/svg/lock.svg'
import '@salesforce/retail-react-app/app/assets/svg/plug.svg'
import '@salesforce/retail-react-app/app/assets/svg/plus.svg'
import '@salesforce/retail-react-app/app/assets/svg/receipt.svg'
import '@salesforce/retail-react-app/app/assets/svg/search.svg'
import '@salesforce/retail-react-app/app/assets/svg/signout.svg'
import '@salesforce/retail-react-app/app/assets/svg/user.svg'
import '@salesforce/retail-react-app/app/assets/svg/visibility.svg'
import '@salesforce/retail-react-app/app/assets/svg/visibility-off.svg'
import '@salesforce/retail-react-app/app/assets/svg/heart.svg'
import '@salesforce/retail-react-app/app/assets/svg/heart-solid.svg'
import '@salesforce/retail-react-app/app/assets/svg/close.svg'

// Custom Icons
import BrandLogoSymbol from '../../assets/svg/brand-logo.svg'
import PaypalSymbol from '../../assets/svg/paypal-icon.svg'
import '../../assets/svg/radio-checked.svg'
import '../../assets/svg/store-icon.svg'
import '../../assets/svg/countryFlags/flag-australia.svg' // AU - Australia
import '../../assets/svg/countryFlags/flag-austria.svg' // AT - Austria
import '../../assets/svg/countryFlags/flag-belgium.svg' // BE - Belgium
import '../../assets/svg/countryFlags/flag-bulgaria.svg' // BG - Bulgaria
import '../../assets/svg/countryFlags/flag-canada.svg' // CA - Canada
import '../../assets/svg/countryFlags/flag-china.svg' // CN - China
import '../../assets/svg/countryFlags/flag-switzerland.svg' // CH - Switzerland
import '../../assets/svg/countryFlags/flag-cyprus.svg' // CY - Cyprus
import '../../assets/svg/countryFlags/flag-czech.svg' // CZ - Czech Republic
import '../../assets/svg/countryFlags/flag-germany.svg' // DE - Germany
import '../../assets/svg/countryFlags/flag-denmark.svg' // DK - Denmark
import '../../assets/svg/countryFlags/flag-estonia.svg' // EE - Estonia
import '../../assets/svg/countryFlags/flag-spain.svg' // ES - Spain
import '../../assets/svg/countryFlags/flag-finland.svg' // FI - Finland
import '../../assets/svg/countryFlags/flag-france.svg' // FR - France
import '../../assets/svg/countryFlags/flag-united-kingdom.svg' // GB - United Kingdom
import '../../assets/svg/countryFlags/flag-greece.svg' // GR - Greece
import '../../assets/svg/countryFlags/flag-croatia.svg' // HR - Croatia
import '../../assets/svg/countryFlags/flag-hungary.svg' // HU - Hungary
import '../../assets/svg/countryFlags/flag-ireland.svg' // IE - Ireland
import '../../assets/svg/countryFlags/flag-iceland.svg' // IS - Iceland
import '../../assets/svg/countryFlags/flag-italy.svg' // IT - Italy
import '../../assets/svg/countryFlags/flag-japan.svg' // JP - Japan
import '../../assets/svg/countryFlags/flag-liechtenstein.svg' // LI - Liechtenstein
import '../../assets/svg/countryFlags/flag-lithuania.svg' // LT - Lithuania
import '../../assets/svg/countryFlags/flag-luxembourg.svg' // LU - Luxembourg
import '../../assets/svg/countryFlags/flag-latvia.svg' // LV - Latvia
import '../../assets/svg/countryFlags/flag-monaco.svg' // MC - Monaco
import '../../assets/svg/countryFlags/flag-moldova.svg' // MD - Moldova
import '../../assets/svg/countryFlags/flag-malta.svg' // MT - Malta
import '../../assets/svg/countryFlags/flag-netherlands.svg' // NL - Netherlands
import '../../assets/svg/countryFlags/flag-norway.svg' // NO - Norway
import '../../assets/svg/countryFlags/flag-new-zealand.svg' // NZ - New Zealand
import '../../assets/svg/countryFlags/flag-poland.svg' // PL - Poland
import '../../assets/svg/countryFlags/flag-portugal.svg' // PT - Portugal
import '../../assets/svg/countryFlags/flag-romania.svg' // RO - Romania
import '../../assets/svg/countryFlags/flag-sweden.svg' // SE - Sweden
import '../../assets/svg/countryFlags/flag-slovenia.svg' // SI - Slovenia
import '../../assets/svg/countryFlags/flag-slovakia.svg' // SK - Slovakia
import '../../assets/svg/countryFlags/flag-united-states.svg' // US - United States

// For non-square SVGs, we can use the symbol data from the import to set the
// proper viewBox attribute on the Icon wrapper.
import AmexSymbol from '@salesforce/retail-react-app/app/assets/svg/cc-amex.svg'
import CVVSymbol from '@salesforce/retail-react-app/app/assets/svg/cc-cvv.svg'
import DiscoverSymbol from '@salesforce/retail-react-app/app/assets/svg/cc-discover.svg'
import LocationSymbol from '@salesforce/retail-react-app/app/assets/svg/location.svg'
import MastercardSymbol from '@salesforce/retail-react-app/app/assets/svg/cc-mastercard.svg'
import SocialPinterestSymbol from '@salesforce/retail-react-app/app/assets/svg/social-pinterest.svg'
import VisaSymbol from '@salesforce/retail-react-app/app/assets/svg/cc-visa.svg'

// TODO: We're hardcoding the `viewBox` for these imported SVGs temporarily as the
// SVG loader plugin is not properly providing us the symbol data on the client side.
AmexSymbol.viewBox = AmexSymbol.viewBox || '0 0 38 22'
BrandLogoSymbol.viewBox = BrandLogoSymbol.viewBox || '0 0 1080 721'
CVVSymbol.viewBox = CVVSymbol.viewBox || '0 0 41 24'
DiscoverSymbol.viewBox = DiscoverSymbol.viewBox || '0 0 38 22'
LocationSymbol.viewBox = LocationSymbol.viewBox || '0 0 16 21'
MastercardSymbol.viewBox = MastercardSymbol.viewBox || '0 0 38 22'
PaypalSymbol.viewBox = PaypalSymbol.viewBox || '0 0 80 20'
SocialPinterestSymbol.viewBox = SocialPinterestSymbol.viewBox || '0 0 21 20'
VisaSymbol.viewBox = VisaSymbol.viewBox || '0 0 38 22'

/**
 * A helper for creating a Chakra-wrapped icon from our own SVG imports via sprite sheet.
 * @param {string} name - the filename of the imported svg (does not include extension)
 * @param {Object} passProps - props that will be passed onto the underlying Icon component
 * @param {Object} localizationAttributes - attributes with localized values that will be passed
 *      onto the underlying Icon component, use `defineMessage` to create localized string.
 *      Additionally, if the icon is rendered outside the provider tree, you'll also need to
 *      pass an intl object from react-intl as a prop to translate the messages.
 */
/* istanbul ignore next */
export const icon = (name, passProps, localizationAttributes) => {
    const displayName = name
        .toLowerCase()
        .replace(/(?:^|[\s-/])\w/g, (match) => match.toUpperCase())
        .replace(/-/g, '')
    const component = forwardRef((props, ref) => {
        const theme = useTheme()
        // NOTE: We want to avoid `useIntl` here because that throws when <IntlProvider> is not in
        // the component ancestry, but we only enforce `intl` if we have `localizationAttributes`.
        let intl = useContext(IntlContext)
        if (localizationAttributes) {
            if (props?.intl) {
                const {intl: intlProp, ...otherProps} = props
                // Allow `props.intl` to take precedence over the intl we found
                intl = intlProp
                props = otherProps
            }
            if (!intl) {
                throw new Error(
                    'To localize messages, you must either have <IntlProvider> in the component ancestry or provide `intl` as a prop'
                )
            }
            Object.keys(localizationAttributes).forEach((key) => {
                passProps[key] = intl.formatMessage(localizationAttributes[key])
            })
        }
        const baseStyle = theme?.components?.Icon?.baseStyle
        return (
            <Icon ref={ref} role="img" aria-label={name} {...baseStyle} {...props} {...passProps}>
                <use role="presentation" xlinkHref={`#${name}`} />
            </Icon>
        )
    })

    component.propTypes = {
        intl: PropTypes.object
    }

    component.displayName = `${displayName}Icon`
    return component
}

// Export Chakra icon components that use our SVG sprite symbol internally
// For non-square SVGs, we can use the symbol data from the import to set the
// proper viewBox attribute on the Icon wrapper.
export const AccountIcon = icon('account')
export const AlertIcon = icon('alert')
export const AmexIcon = icon('cc-amex', {viewBox: AmexSymbol.viewBox})
export const AppleIcon = icon('apple')
export const BasketIcon = icon('basket')
export const CheckIcon = icon('check')
export const CheckCircleIcon = icon('check-circle')
export const ChevronDownIcon = icon('chevron-down')
export const ChevronLeftIcon = icon('chevron-left')
export const ChevronRightIcon = icon('chevron-right')
export const ChevronUpIcon = icon('chevron-up')
export const CVVIcon = icon('cc-cvv', {viewBox: CVVSymbol.viewBox})
export const CloseIcon = icon('close')
export const DashboardIcon = icon('dashboard')
export const DiscoverIcon = icon('cc-discover', {viewBox: DiscoverSymbol.viewBox})
export const FigmaLogo = icon('figma-logo')
export const FilterIcon = icon('filter')
export const FileIcon = icon('file')
export const GithubLogo = icon('github-logo')
export const GoogleIcon = icon('google')
export const HamburgerIcon = icon('hamburger')
export const HeartIcon = icon('heart')
export const HeartSolidIcon = icon('heart-solid')
export const InfoIcon = icon('info')
export const LikeIcon = icon('like')
export const LockIcon = icon(
    'lock',
    {
        'aria-hidden': false,
        focusable: true
    },
    {
        'aria-label': defineMessage({
            id: 'icons.assistive_msg.lock',
            defaultMessage: 'Secure'
        })
    }
)
export const LocationIcon = icon('location')
export const PlugIcon = icon('plug')
export const PlusIcon = icon('plus')
export const MastercardIcon = icon('cc-mastercard', {viewBox: MastercardSymbol.viewBox})
export const RadioCheckedIcon = icon('radio-checked')
export const ReceiptIcon = icon('receipt')
export const SearchIcon = icon('search', {'aria-hidden': true})
export const SocialFacebookIcon = icon('social-facebook')
export const SocialInstagramIcon = icon('social-instagram')
export const SocialPinterestIcon = icon('social-pinterest', {
    viewBox: SocialPinterestSymbol.viewBox
})
export const SocialTwitterIcon = icon('social-twitter')
export const SocialYoutubeIcon = icon('social-youtube')
export const SignoutIcon = icon('signout')
export const UserIcon = icon('user')
export const VisaIcon = icon('cc-visa', {viewBox: VisaSymbol.viewBox})
export const VisibilityIcon = icon('visibility')
export const VisibilityOffIcon = icon('visibility-off')

// Custom Icons calling
export const BrandLogo = icon('brand-logo', {viewBox: BrandLogoSymbol.viewBox})
export const PaypalIcon = icon('paypal', {viewBox: PaypalSymbol.viewBox})
export const StoreIcon = icon('store-icon')
export const FlagAUIcon = icon('flag-australia')
export const FlagATIcon = icon('flag-austria')
export const FlagBEIcon = icon('flag-belgium')
export const FlagBGIcon = icon('flag-bulgaria')
export const FlagCAIcon = icon('flag-canada')
export const FlagCHIcon = icon('flag-switzerland')
export const FlagCNIcon = icon('flag-china')
export const FlagCYIcon = icon('flag-cyprus')
export const FlagCZIcon = icon('flag-czech')
export const FlagDEIcon = icon('flag-germany')
export const FlagDKIcon = icon('flag-denmark')
export const FlagEEIcon = icon('flag-estonia')
export const FlagESIcon = icon('flag-spain')
export const FlagFIIcon = icon('flag-finland')
export const FlagFRIcon = icon('flag-france')
export const FlagGBIcon = icon('flag-united-kingdom')
export const FlagGRIcon = icon('flag-greece')
export const FlagHRIcon = icon('flag-croatia')
export const FlagHUIcon = icon('flag-hungary')
export const FlagIEIcon = icon('flag-ireland')
export const FlagISIcon = icon('flag-iceland')
export const FlagITIcon = icon('flag-italy')
export const FlagJPIcon = icon('flag-japan')
export const FlagLIIcon = icon('flag-liechtenstein')
export const FlagLTIcon = icon('flag-lithuania')
export const FlagLUIcon = icon('flag-luxembourg')
export const FlagLVIcon = icon('flag-latvia')
export const FlagMCIcon = icon('flag-monaco')
export const FlagMDIcon = icon('flag-moldova')
export const FlagMTIcon = icon('flag-malta')
export const FlagNLIcon = icon('flag-netherlands')
export const FlagNOIcon = icon('flag-norway')
export const FlagNZIcon = icon('flag-new-zealand')
export const FlagPLIcon = icon('flag-poland')
export const FlagPTIcon = icon('flag-portugal')
export const FlagROIcon = icon('flag-romania')
export const FlagSEIcon = icon('flag-sweden')
export const FlagSIIcon = icon('flag-slovenia')
export const FlagSKIcon = icon('flag-slovakia')
export const FlagUSIcon = icon('flag-united-states')
