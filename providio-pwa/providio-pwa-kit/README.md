# The Providio PWA Kit
The Providio PWA kit (Retail React app) is a storefront technology for headless commerce using **Salesforce Commerce APIs and React**.
* It provides front-end developers with a more flexible and agile approach to building and maintaining modern shopping experiences.
* It leverages popular open-source libraries in the React ecosystem, such as **Chakra UI** components, **Emotion** (CSS-in-JS), **Webpack**, and many more.

# Requirements
* Node 22 or later
* npm 10 or later

# Getting Started
* Navigate to providio-pwa-kit directory in your terminal and install the node dependencies
  ~~~
  npm install
  ~~~
* Open **default.js** and enter your respective commerce API configs.
  ~~~
  commerceAPI: {
        proxyPath: '/mobify/proxy/api',
        parameters: {
            clientId: '********************',
            organizationId: '*********************',
            shortCode: '***************',
            siteId: 'RefArch'
        }
    }
  ~~~

* **Run the Project Locally**
  ~~~
  npm start
  ~~~

# Documentation
The full documentation for PWA Kit and Managed Runtime is hosted on the Salesforce Developers portal.
* [Get Started](https://developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/getting-started.html)
* [Skills for Success](https://developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/skills-for-success.html)
* [Set Up API Access](https://developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/setting-up-api-access.html)
* [Configuration Options](https://developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/configuration-options.html)
* [Proxy Requests](https://developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/proxying-requests.html)
* [Push and Deploy Bundles](https://developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/pushing-and-deploying-bundles.html)
* [The Retail React App](https://developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/retail-react-app.html)
* [Rendering](https://developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/rendering.html)
* [Routing](https://developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/routing.html)
* [Phased Headless Rollouts](https://developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/phased-headless-rollouts.html)
* [Launch Your Storefront](https://developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/launching-your-storefront.html)

