import ReactGA from 'react-ga4'
import TagManager from 'react-gtm-module'

class GoogleServicesAPI {
    constructor(config = {}) {
        /**
         * Default config
         */
        this._config = config
        /**
         * Defines if the component is ready
         */
        this._isReady = false

        /**
         * Initializes component
         *
         * @param {object} args - Custom parameters
         * @param {object} data - Built-in data utilities (addLayer: addLayer.bind)
         */
        this.initialize = (gaMeasurementID, gtmId) => {
            this._isReady = true
            if (gaMeasurementID) {
                ReactGA.initialize(gaMeasurementID)
            }
            if (gtmId) {
                const tagManagerArgs = {
                    gtmId: gtmId
                }
                TagManager.initialize(tagManagerArgs)
            }
        }

        /**
         * Checks if can add event to ga4
         *
         * @returns {Promise<boolean>}
         */
        this._canAddEvent = async () => {
            return new Promise((resolve, reject) => {
                if (typeof window !== 'undefined' && window.gtag) {
                    resolve(true)
                }
                reject(false)
            })
        }

        /**
         * Pushes data to ga4
         *
         * @param {object} data - Object to be pushed to google analytics
         * @returns {object} - sent object
         */
        this._pushEvent = (data) => {
            if (data?.gaMeasurementID) {
                const eventName = data?.eventName
                const params = data?.params
                ReactGA.event(eventName, params)
                return data
            }
        }

        /**
         * Checks if can add event and starts to push it to ga4
         *
         * @param {object} data - Object to be pushed to gtm
         * @returns {object} - sent object
         */
        this.addEvent = async (data) => (await this._canAddEvent()) && this._pushEvent(data)

        /**
         * Checks if can add layer to gtm
         *
         * @returns {Promise<boolean>}
         */
        this._canAddLayer = async () => {
            return new Promise((resolve, reject) => {
                if (typeof window !== 'undefined' && window.dataLayer) {
                    resolve(true)
                }
                reject(false)
            })
        }

        /**
         * Pushes data to gtm
         *
         * @param {object} data - Object to be pushed to gtm
         * @returns {object} - sent object
         */
        this._pushLayer = (data) => {
            if (data?.gtmID) {
                window.dataLayer = window.dataLayer || []
                window.dataLayer.length = 0
                window.dataLayer.push(data?.dataLayerObj)
                return data
            }
        }

        /**
         * Checks if can add layer and starts to push it gtm
         *
         * @param {object} data - Object to be pushed to gtm
         * @returns {object} - sent object
         */
        this.addLayer = async (data) => (await this._canAddLayer()) && this._pushLayer(data)
    }
}

export default GoogleServicesAPI
