import React, {useEffect, useState} from 'react'
import PropTypes from 'prop-types'
import useNavigation from '@salesforce/retail-react-app/app/hooks/use-navigation'
import {getAppOrigin} from '@salesforce/pwa-kit-react-sdk/utils/url'
import {PayPalScriptProvider, PayPalButtons} from '@paypal/react-paypal-js'
import {useCurrentBasket} from '../../../hooks/use-current-basket'

const PayPalContainer = ({props}) => {
    const {basket, isExpressPaypal} = props
    const navigate = useNavigation()

    const shipment = basket?.shipments?.find((shipment) => {
        return shipment.shipmentId === 'me'
    })
    const shippingAddress = shipment?.shippingAddress
    const purchaseDetails =
        isExpressPaypal || !shippingAddress
            ? {
                  purchase_units: [
                      {
                          amount: {
                              currency_code: basket?.currency,
                              value: basket?.orderTotal?.toString()
                          }
                      }
                  ]
              }
            : {
                  purchase_units: [
                      {
                          amount: {
                              currency_code: basket?.currency,
                              value: basket?.orderTotal?.toString()
                          },
                          shipping: {
                              address: {
                                  address_line_1: shippingAddress?.address1,
                                  address_line_2: shippingAddress?.address2,
                                  admin_area_2: shippingAddress?.city,
                                  admin_area_1: shippingAddress?.stateCode,
                                  postal_code: shippingAddress?.postalCode,
                                  country_code: shippingAddress?.countryCode
                              }
                          }
                      }
                  ],
                  application_context: {
                      shipping_preference: 'SET_PROVIDED_ADDRESS'
                  }
              }

    return (
        <PayPalButtons
            fundingSource="paypal"
            onError={() => {}}
            onCancel={() => {}}
            createOrder={async (data, actions) => {
                return actions.order.create(purchaseDetails)
            }}
            onApprove={async (data, actions) => {
                return actions.order.authorize().then((resp) => {
                    if (resp) {
                        navigate('/checkout/paypal-confirm', 'push', {
                            resp,
                            isExpressPaypal
                        })
                    }
                })
            }}
        />
    )
}

const PayPal = (props) => {
    const {data: basket} = useCurrentBasket()
    const [paypalAPIKeys, setPaypalAPIKeys] = useState(null)

    useEffect(() => {
        const fetchPayPalAPIKeys = async () => {
            try {
                const paypalAPIKeysURL = `${getAppOrigin()}/paypal-api-keys`
                const data = await fetch(`${paypalAPIKeysURL}/`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    }
                }).then((resp) => {
                    return resp.json()
                })
                setPaypalAPIKeys(data)
            } catch (error) {
                console.error('Error fetching PayPal API keys:', error)
            }
        }

        if (basket?.currency) {
            fetchPayPalAPIKeys()
        }
    }, [basket?.currency])

    const initialOptions = {
        'client-id': paypalAPIKeys?.clientID,
        intent: 'authorize',
        currency: basket?.currency
    }

    if (!paypalAPIKeys || !initialOptions['client-id']) {
        return
    }
    const properties = {basket, ...props}

    return (
        <PayPalScriptProvider options={initialOptions}>
            <PayPalContainer props={properties} />
        </PayPalScriptProvider>
    )
}

PayPalContainer.propTypes = {
    props: PropTypes.object,
    basket: PropTypes.object,
    onBillingSubmit: PropTypes.func,
    isExpressPaypal: PropTypes.bool
}

export default PayPal
