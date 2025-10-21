const formatToCamelCase = (input) =>
    input.replace(/[-_][a-z]/g, (match) => match.charAt(1).toUpperCase())

/**
 * Recursively formats all keys and string values containing hyphens or underscores to camelCase.
 * Leaves other values untouched.
 *
 * @param {any} data - The input object, array, or value.
 * @returns {any} - A new structure with formatted keys and string values.
 */
export const parseObjectToCamelCase = (data) => {
    if (Array.isArray(data)) {
        return data.map(parseObjectToCamelCase)
    }

    if (data !== null && typeof data === 'object') {
        return Object.entries(data).reduce((formattedObj, [key, value]) => {
            const formattedKey = /[-_]/.test(key) ? formatToCamelCase(key) : key

            let formattedValue
            if (typeof value === 'string' && /[-_]/.test(value)) {
                formattedValue = formatToCamelCase(value)
            } else {
                formattedValue = parseObjectToCamelCase(value)
            }

            formattedObj[formattedKey] = formattedValue
            return formattedObj
        }, {})
    }

    return data
}
