import {getSfmcAPIKeys} from '../custom-api/sfmc/services/sfmc-api-handler'
import {getAuthSfmcToken} from '../custom-api/sfmc/services/sfmc-api-handler'

/**
 * Converts order data to an XML string for processing in SFMC order confirmation request .
 * @param {Object} order - The order data to convert to XML.
 * @returns {string} - The XML string representing the order.
 */
function orderToXML(order) {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<order order-no="${order.orderNo}">
    <order-date>${new Date(order.creationDate).toISOString()}</order-date>
    <created-by>${order.createdBy}</created-by>
    <original-order-no>${order.orderNo}</original-order-no>
    <currency>${order.currency}</currency>
    <customer-locale>${order.siteId}</customer-locale>
    <taxation>${order.taxation}</taxation>
    <customer>
        <customer-no>${order.customerInfo.customerNo}</customer-no>
        <customer-name>${order.customerInfo.customerName}</customer-name>
        <customer-email>${order.customerInfo.email}</customer-email>
        <billing-address>
            <first-name>${order.billingAddress.firstName}</first-name>
            <last-name>${order.billingAddress.lastName}</last-name>
            <address1>${order.billingAddress.address1}</address1>
            <city>${order.billingAddress.city}</city>
            <postal-code>${order.billingAddress.postalCode}</postal-code>
            <state-code>${order.billingAddress.stateCode}</state-code>
            <country-code>${order.billingAddress.countryCode}</country-code>
            <phone>${order.billingAddress.phone}</phone>
        </billing-address>
    </customer>
    <status>
        <order-status>${order.status}</order-status>
        <shipping-status>${order.shippingStatus}</shipping-status>
        <confirmation-status>${order.confirmationStatus}</confirmation-status>
        <payment-status>${order.paymentStatus}</payment-status>
    </status>
    <product-lineitems>
        ${order?.productItems
            ?.map(
                (item) => `
        <product-lineitem>
            <net-price>${item.priceAfterOrderDiscount}</net-price>
            <tax>${item.tax}</tax>
            <gross-price>${item.price}</gross-price>
            <base-price>${item.basePrice}</base-price>
            <lineitem-text>${item.itemText}</lineitem-text>
            <tax-basis>${item.taxBasis}</tax-basis>
            <product-id>${item.productId}</product-id>
            <product-name>${item.productName}</product-name>
            <quantity unit="">${item.quantity}</quantity>
            <tax-rate>${item.taxRate}</tax-rate>
            <shipment-id>${item.shipmentId}</shipment-id>
            <gift>${item.gift}</gift>
        </product-lineitem>`
            )
            .join('')}
    </product-lineitems>
    <giftcertificate-lineitems>
        ${order?.giftCertificateItems
            ?.map(
                (gcLi) => `
        <giftcertificate-lineitem>
            <net-price>${gcLi.amount}</net-price>
            <gross-price>${gcLi.amount}</gross-price>
            <base-price>${gcLi.amount}</base-price>
            <lineitem-text>Gift Certificate</lineitem-text>
            <recipient-email>${gcLi.recipientEmail}</recipient-email>
            <sender-name>${gcLi.senderName}</sender-name>
            <recipient-name>${gcLi.recipientName}</recipient-name>
            <shipment-id>${gcLi.shipmentId}</shipment-id>
            <custom-attributes>
                <custom-attribute attribute-id="giftCertificateNumber">${gcLi.giftCertificateItemId}</custom-attribute>
            </custom-attributes>
        </giftcertificate-lineitem>`
            )
            .join('')}
    </giftcertificate-lineitems>
    <shipping-lineitems>
        ${order?.shippingItems
            ?.map(
                (item) => `
        <shipping-lineitem>
            <net-price>${item.price}</net-price>
            <tax>${item.tax}</tax>
            <gross-price>${item.price}</gross-price>
            <base-price>${item.basePrice}</base-price>
            <lineitem-text>${item.itemText}</lineitem-text>
            <tax-basis>${item.taxBasis}</tax-basis>
            <item-id>${item.itemId}</item-id>
            <shipment-id>${item.shipmentId}</shipment-id>
            <tax-rate>${item.taxRate}</tax-rate>
        </shipping-lineitem>`
            )
            .join('')}
    </shipping-lineitems>
    <shipments>
        ${order?.shipments
            ?.map(
                (shipment) => `
        <shipment shipment-id="${shipment.shipmentId}">
            <status>
                <shipping-status>${shipment.shippingStatus}</shipping-status>
            </status>
            <shipping-method>${shipment.shippingMethod.name}</shipping-method>
            <shipping-address>
                <first-name>${shipment.shippingAddress.firstName}</first-name>
                <last-name>${shipment.shippingAddress.lastName}</last-name>
                <address1>${shipment.shippingAddress.address1}</address1>
                <city>${shipment.shippingAddress.city}</city>
                <postal-code>${shipment.shippingAddress.postalCode}</postal-code>
                <state-code>${shipment.shippingAddress.stateCode}</state-code>
                <country-code>${shipment.shippingAddress.countryCode}</country-code>
                <phone>${shipment.shippingAddress.phone}</phone>
            </shipping-address>
            <gift>${shipment.gift}</gift>
        </shipment>`
            )
            .join('')}
    </shipments>
    <totals>
        <merchandize-total>
            <net-price>${order.productSubTotal}</net-price>
            <tax>${order.merchandizeTotalTax}</tax>
            <gross-price>${order.productTotal}</gross-price>
        </merchandize-total>
        <adjusted-merchandize-total>
            <net-price>${order.orderTotal}</net-price>
            <tax>${order.adjustedMerchandizeTotalTax}</tax>
            <gross-price>${order.orderTotal}</gross-price>
        </adjusted-merchandize-total>
        <shipping-total>
            <net-price>${order.shippingTotal}</net-price>
            <gross-price>${order.shippingTotal}</gross-price>
        </shipping-total>
        <order-total>
            <net-price>${order.orderTotal}</net-price>
            <tax>${order.taxTotal}</tax>
            <gross-price>${order.orderTotal}</gross-price>
        </order-total>
    </totals>
    <payments>
        ${order?.paymentInstruments
            ?.map(
                (payment) => `
        <payment>
            <credit-card>
                <card-type>${payment?.paymentCard?.cardType}</card-type>
                <card-number>${payment?.paymentCard?.maskedNumber}</card-number>
                <expiration-month>${payment?.paymentCard?.expirationMonth}</expiration-month>
                <expiration-year>${payment?.paymentCard?.expirationYear}</expiration-year>
            </credit-card>
            <amount>${payment.amount}</amount>
            <processor-id>${payment.paymentMethodId}</processor-id>
        </payment>`
            )
            .join('')}
    </payments>
</order>`.replace(/\n/g, '')
}

/**
 * Generates XML for subscribing a user to SFMC.
 * @param {string} email - The email address to subscribe.
 * @param {Object} sfmcConfig - SFMC configuration object containing API credentials.
 * @returns {string} - The XML for creating a subscription.
 */
function generateSubscriptionXml(email, sfmcConfig, token) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope" xmlns:a="http://schemas.xmlsoap.org/ws/2004/08/addressing" xmlns:u="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd">
    <s:Header>
        <a:Action s:mustUnderstand="1">Create</a:Action>
        <a:To s:mustUnderstand="1">https://${sfmcConfig.subDomain}.soap.marketingcloudapis.com/Service.asmx</a:To>
        <fueloauth xmlns="http://exacttarget.com">${token}</fueloauth>
    </s:Header>
    <s:Body xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">
        <CreateRequest xmlns="http://exacttarget.com/wsdl/partnerAPI">
            <Objects xsi:type="Subscriber">
                <ObjectID xsi:nil="true"></ObjectID>
                <CustomerKey>${email}</CustomerKey>
                <EmailAddress>${email}</EmailAddress>
                <Lists>
                    <ID>${sfmcConfig.SubscriberListId}</ID>
                    <ObjectID xsi:nil="true"></ObjectID>
                </Lists>
            </Objects>
        </CreateRequest>
    </s:Body>
</s:Envelope>`
}

/**
 * Generates an order confirmation payload for SFMC.
 * @param {Object} order - The order data to be used in the confirmation.
 * @returns {Object} - The payload object for sending order confirmation via SFMC.
 */
export async function SfmcOrderConfirmationPayload(order) {
    const sfmcConfig = await getSfmcAPIKeys()
    console.log('sfmc Order payload', sfmcConfig)
    const OrderAsXML = orderToXML(order)
    return {
        payload: {
            To: {
                Address: order.customerInfo.email,
                SubscriberKey: order.customerInfo.email,
                ContactAttributes: {
                    SubscriberAttributes: {
                        FirstName: order.customerInfo.customerName,
                        OrderNumber: order.orderNo,
                        OrderAsXML
                    }
                }
            }
        },
        key: sfmcConfig.sfmcKeysResults.odrConfirmEmailKey
    }
}

/**
 * Generates an account creation payload for SFMC.
 * @param {Object} account - The account information to use for the payload.
 * @returns {Object} - The payload object for creating an account in SFMC.
 */
export async function SfmcAccountCreationPayload(account) {
    const sfmcConfig = await getSfmcAPIKeys()
    return {
        payload: {
            To: {
                Address: account.email,
                SubscriberKey: account.email,
                ContactAttributes: {
                    SubscriberAttributes: {
                        FirstName: account.firstName,
                        LastName: account.lastName
                    }
                }
            }
        },
        key: sfmcConfig.sfmcKeysResults.accountEmailkey
    }
}

/**
 * Gets subscription data (auth token and XML) for a given email for SFMC.
 * @param {string} email - The email to get the data for.
 * @returns {Promise<{token: string, subsXml: string}>} A promise with the token and subscription XML.
 */
export async function getSubscriptionData(email) {
    const sfmcConfig = await getSfmcAPIKeys()
    const token = await getAuthSfmcToken()
    const subsXml = generateSubscriptionXml(email, sfmcConfig.sfmcKeysResults, token)
    return {
        token,
        subsXml
    }
}
