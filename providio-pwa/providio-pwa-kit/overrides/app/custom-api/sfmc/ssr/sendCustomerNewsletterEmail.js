import sfmcKeys from '../sfmc-api-keys'

export const sendCustomerNewsletterEmail = async (req, res) => {
    const {subscriptionData} = req.body
    const sfmcConfig = await sfmcKeys()

    const url = `https://${sfmcConfig.subDomain}.soap.marketingcloudapis.com/Service.asmx`

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'text/xml;charset=UTF-8'
            },
            body: subscriptionData.subsXml
        })

        if (!response.ok) {
            throw new Error('Failed to send order confirmation email')
        }

        const responseData = await response.text()

        res.status(200).send({
            success: true,
            data: responseData
        })
    } catch (error) {
        console.error('An error occurred:', error.message)
        const errorText = error.response ? await error.response.text() : error.message
        console.error('Detailed error:', errorText)
        res.status(500).send({error: errorText})
    }
}
