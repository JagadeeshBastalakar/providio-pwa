import {sendCustomerSfmcEmail} from './sendCustomerSfmcEmail'
import {getSfmcAuthToken} from './sfmcAuth'
import {sendCustomerNewsletterEmail} from './sendCustomerNewsletterEmail'
import sfmcApiKeys from '../sfmc-api-keys'

function registerSfmcEndPoints(app) {
    app.post('/sfmc-api-keys', async (req, res) => {
        try {
            const sfmcKeysResults = await sfmcApiKeys()
            res.status(200).send({sfmcKeysResults})
        } catch (error) {
            res.status(500).send(error)
        }
    })

    app.post('/sfmc/auth-token', async (req, res) => {
        getSfmcAuthToken(req, res)
    })

    app.post('/sfmc/send-email', async (req, res) => {
        sendCustomerSfmcEmail(req, res)
    })

    app.post('/sfmc/send-newsletter-email', async (req, res) => {
        sendCustomerNewsletterEmail(req, res)
    })
}

export {registerSfmcEndPoints}
