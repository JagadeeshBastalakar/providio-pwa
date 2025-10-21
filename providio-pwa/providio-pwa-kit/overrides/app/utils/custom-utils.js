import {getConfig} from '@salesforce/pwa-kit-runtime/utils/ssr-config'

// Getting the button style value
export const getButtonStyle = (style) => {
    if (style && style === 'btn-curve') {
        return '3rem'
    }
}

// Getting the alignment value
export const getAlignment = (alignment) => {
    if (alignment && alignment === 'left') {
        return '15%'
    } else if (alignment && alignment === 'center') {
        return '50%'
    } else {
        return '85%'
    }
}

// Function to convert string like "height-400" into a value like 400px
export const getHeight = (heightString) => {
    if (heightString) {
        const heightNumber = parseInt(heightString.split('-')[1]) // Extracting the number part after "-"
        const data = `${heightNumber}px` // Adding "px" unit
        return data
    }
}

export const customCategoryUrlBuilder = (url) => {
    const siteData = getConfig().app
    const siteID = siteData.defaultSite
    const siteURL = url
    const urlParams = siteURL.substring(siteURL.indexOf(siteID) + siteID.length)
    let categoryURLParams = urlParams.split('/').filter((item) => item && !item.includes('?'))

    // Check if "spaces" exists in categoryURLParams and removes the spaces
    if (categoryURLParams[0].includes('%20')) {
        categoryURLParams[0] = categoryURLParams[0].split('%20').join('')
    }
    // Check and add "s" to the end of first item in categoryURLParams if it doesn't already end with "s"
    if (!categoryURLParams[0].endsWith('s')) {
        categoryURLParams[0] += 's'
    }

    // Construct final URL based on the modified categoryURLParams
    const finalURL = '/category/' + categoryURLParams.join('-')

    return finalURL
}

/**
 * Function to build custom query params
 * @param {Object} parameters
 * return {Array} result
 */
export const buildQueryParams = (parameters) => {
    let result = []
    for (let key in parameters) {
        if (key !== undefined && parameters[key].length > 0) {
            result.push(parameters[key])
        }
    }
    return result
}

/**
 * Function to find full name based on countrycode
 * @param {String} countryCode
 * @param {Object} options
 * return {String} result
 */
export const findFullName = (countryCode, options) => {
    const option = options?.find((item) => item.value === countryCode)
    return option ? option.label : countryCode
}

/**
 * Formats the given phone number to add spaces and symbols
 * @param {string} - Phone number to be formatted
 * @returns {string}  - Formatted phone number
 */
export const formatPhoneNumber = (value, countryCode) => {
    if (!value) return value
    const phoneNumber = value.replace(/[^\d]/g, '')
    const phoneNumberLength = phoneNumber.length
    if (phoneNumberLength < 4) return phoneNumber
    if (countryCode === 'US' || countryCode === 'CA') {
        if (phoneNumberLength < 7) {
            return `(${phoneNumber.slice(0, 3)}) ${phoneNumber.slice(3)}`
        }
        return `(${phoneNumber.slice(0, 3)}) ${phoneNumber.slice(3, 6)}-${phoneNumber.slice(6, 10)}`
    }
    return phoneNumber
}
