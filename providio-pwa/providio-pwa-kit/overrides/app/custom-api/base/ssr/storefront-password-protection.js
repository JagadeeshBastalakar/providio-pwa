/**
 * Storefront Basic Authentication - Site Restrictions
 * Middleware function to handle basic authentication.
 * It checks if the route should skip authentication, or if the provided
 * authorization header matches any valid credentials.
 *
 * @param {Object} req - The Express request object.
 * @param {Object} res - The Express response object.
 * @param {Function} next - The next middleware function in the stack.
 */
export default async function storefrontPasswordProtection(req, res, next) {
    const storefrontPasswordProtectionEnabled =
        process.env.STOREFRONT_PASSWORD_PROTECTION_ENABLE == 'true'
    const AUTH = [
        {
            username: process.env.STOREFRONT_USER_NAME,
            password: process.env.STOREFRONT_PASSWORD
        }
    ]

    if (!storefrontPasswordProtectionEnabled) {
        return next()
    }

    const skipRoutesPattern = /^(\/proxy|\/mobify|\/callback)/
    const skipRoutePrefixes = ['/ssr-api-', '/validate-', '/get-', '/set-']
    const shouldSkipAuth =
        skipRoutesPattern.test(req.path) ||
        skipRoutePrefixes.some((prefix) => req.path.startsWith(prefix))

    if (shouldSkipAuth) {
        return next()
    }

    const authorization = (req.get('authorization') || '').split(' ')[1] || ''
    const [username, password] = Buffer.from(authorization, 'base64').toString().split(':')
    const hasValidAuth = AUTH.some(
        (auth) => auth.username === username && auth.password === password
    )

    if (hasValidAuth) {
        return next()
    } else {
        res.set('WWW-Authenticate', 'Basic realm="Storefront"')
        return res
            .status(401)
            .send('Auth Required! Please enter storefront credentials to access the site.')
    }
}
