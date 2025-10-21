'use strict';

var Logger = require('dw/system/Logger');
var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');
var shipRocketServices = require('*/cartridge/scripts/services/shipRocketServices');

/**
* Gets the shipping courier services from the shipRocket
* @returns courier service details
*/
function getCourierServices(pincode, weight) {
    var service = shipRocketServices.getCourierServices();

    try {
        service.setRequestMethod('GET');
        service.addHeader('Content-Type', 'application/json');
        service.addHeader('Authorization', 'Bearer ' + getShipRocketAuthToken());
        var requestBody = {
            pickup_postcode: corePreferences.getPreference('shipRocketPickUpZipCode'),
            delivery_postcode: pincode || corePreferences.getPreference('shipRocketDeliveryZipCode'),
            weight: weight || 2,
            cod: 0
        };
        var payloadStr = Object.keys(requestBody)
            .map(function(key) {
                return encodeURIComponent(key) + '=' + encodeURIComponent(requestBody[key]);
            })
            .join('&');
        var serviceUrl = service.getURL();
        service.setURL(serviceUrl+"?"+ payloadStr);
        var result = service.call();

        if (result.ok) {
            return result.object;
        } else {
            Logger.error('ShipRocket API Error: {0}', result.errorMessage);
            return null;
        }
    } catch (e) {
        Logger.error('Error calling ShipRocket API: {0}', e.toString());
        return null;
    }
}

/**
* Gets the Auth token from the shipRocket auth service
* @returns Token to be used for other services
*/
function getShipRocketAuthToken() {
    var shiprocketService = shipRocketServices.getAuthToken();
    try {
        var result = shiprocketService.call({
            email : corePreferences.getPreference('shipRocketEmail'),
            password: corePreferences.getPreference('shipRocketPassword')
        });
        if (result.ok) {
            return result.object.token;
        } else {
            Logger.error('ShipRocket Auth API Error: {0}', result.errorMessage);
            return null;
        }
    } catch (e) {
        Logger.error('Error calling ShipRocket Auth API: {0}', e.toString());
        return null;
    }
}

/**
* Send the order details to the shipRocket service
* @returns response from the service
*/
function sendOrderDetails(orderRequest) {
    var service = shipRocketServices.sendOrderDetails();

    try {
        service.setRequestMethod('POST');
        service.addHeader('Content-Type', 'application/json');
        service.addHeader('Authorization', 'Bearer ' + getShipRocketAuthToken());
        var result = service.call(JSON.stringify(orderRequest));

        if (result.ok) {
            return result.object;
        } else {
            Logger.error('ShipRocket API Error: {0}', result.errorMessage);
            return null;
        }
    } catch (e) {
        Logger.error('Error calling ShipRocket API: {0}', e.toString());
        return null;
    }
}

/**
* Gets the order details for Server side API call
* @returns {Object} order details
*/
function getOrderObject(orderId) {
    var OrderMgr = require('dw/order/OrderMgr');
    var collections = require('*/cartridge/scripts/util/collections');
    var order = OrderMgr.getOrder(orderId);
    var shippingAddress = order.shipments[0].shippingAddress;
    var paymentMethod = order.paymentInstruments[0].paymentMethod;
    var items = [];
    collections.forEach(order.productLineItems, function (lineItem){
        var productData = {};
        productData.name = lineItem.lineItemText;
        productData.sku = lineItem.productID;
        productData.units = lineItem.quantity.value;
        productData.selling_price = lineItem.adjustedPrice.value;
        productData.discount = '0';
        productData.tax = lineItem.tax.value;
        productData.hsn = lineItem.productID;
        items.push(productData);
    });
    var orderData ={
        'order_id': orderId,
        'order_date': order.creationDate,
        'pickup_location': 'WareHouse',
        'channel_id': '6571977',
        'comment': 'Reseller: M/s Goku',
        'billing_customer_name': order.customerName,
        'billing_last_name': order.billingAddress.lastName,
        'billing_address': order.billingAddress.address1,
        'billing_address_2': order.billingAddress.address2,
        'billing_city': order.billingAddress.city,
        'billing_pincode': order.billingAddress.postalCode,
        'billing_state': order.billingAddress.stateCode,
        'billing_country': order.billingAddress.countryCode.value,
        'billing_email': order.customerEmail,
        'billing_phone': order.billingAddress.phone.split(' ')[1],
        'shipping_is_billing': true,
        'shipping_customer_name': order.customerName,
        'shipping_last_name': shippingAddress.lastName,
        'shipping_address': shippingAddress.address1,
        'shipping_address_2': shippingAddress.address2,
        'shipping_city': shippingAddress.city,
        'shipping_pincode': shippingAddress.postalCode,
        'shipping_country': shippingAddress.countryCode,
        'shipping_state': shippingAddress.stateCode,
        'shipping_email':  order.customerEmail,
        'shipping_phone': shippingAddress.phone.split(' ')[1],
        'order_items': items,
        'payment_method': paymentMethod,
        'shipping_charges': order.shippingTotalGrossPrice.value,
        'giftwrap_charges': '0',
        'transaction_charges': '0',
        'total_discount': '0',
        'sub_total': order.totalGrossPrice.value,
        'length': '10',
        'breadth': '15',
        'height': '20',
        'weight': '2'
    }
    return orderData;
}

/**
* Gets the order details for Server side API call
* @returns {Object} order details
*/
function calculateTotalBasketWeight(basket) {
    var totalWeight = 0.5;

    if (!basket) {
        return totalWeight;
    }

    var productLineItems = basket.getAllProductLineItems();
    var iter = productLineItems.iterator();

    while (iter.hasNext()) {
        var pli = iter.next();
        var product = pli.product;

        if (product && product.custom && product.custom.weight) {
            var weight = parseFloat(product.custom.weight);
            var quantity = pli.quantity.value;

            totalWeight += (weight * quantity);
        }
    }

    return totalWeight.toFixed(2);
}

/**
* Updates the inventory details to the ship rocket
* @returns response from the service
*/
function updateInventoryStatus(sku,quantity,productId){
    var service = shipRocketServices.updateInventoryStatus();
    try {
        service.setRequestMethod('PUT');
        service.addHeader('Content-Type', 'application/json');
        service.addHeader('Authorization', 'Bearer ' + getShipRocketAuthToken());
        var serviceUrl = service.getURL();
        service.setURL(serviceUrl+ productId +"/update");
        var result = service.call({
            quantity : quantity
        });

        if (result.ok) {
            return result.object;
        } else {
            Logger.error('ShipRocket API Error: {0}', result.errorMessage);
            return null;
        }
    } catch (e) {
        Logger.error('Error calling ShipRocket API: {0}', e.toString());
        return null;
    }

}

/**
* Gets the order details for Server side API call
* @returns {Object} order details
*/
function getInventoryDetails(){
    var service = shipRocketServices.getInventoryDetails();
    try {
        service.setRequestMethod('GET');
        service.addHeader('Content-Type', 'application/json');
        service.addHeader('Authorization', 'Bearer ' + getShipRocketAuthToken());
        var result = service.call();

        if (result.ok) {
            return result.object.data;
        } else {
            Logger.error('ShipRocket API Error: {0}', result.errorMessage);
            return null;
        }
    } catch (e) {
        Logger.error('Error calling ShipRocket API: {0}', e.toString());
        return null;
    }

}

/**
* Iterating through order and calling the inventory status to shipRocket
* @returns response from the service
*/
function updateInventoryForBasketItems(orderId) {
    var OrderMgr = require('dw/order/OrderMgr');
    var collections = require('*/cartridge/scripts/util/collections');
    var order = OrderMgr.getOrder(orderId);
    var getInventory = getInventoryDetails();
    var productId;
    collections.forEach(order.productLineItems, function (lineItem){
        var sku = lineItem.productID;
        var quantity = lineItem.quantityValue;
        getInventory.forEach(function(Inventory){
            if(sku == Inventory.sku){
                productId = Inventory.id;
            }
        });
        var result = updateInventoryStatus(sku,quantity,productId);
        if (!result.ok) {
            require('dw/system/Logger').getLogger('shiprocket').error('Inventory sync failed for {0}: {1}', sku, result.errorMessage);
        }
    });
        
        
}

/**
* Gets all the necessary data to call the shipRocket function to get the courier services
* @returns the sortedCourierServices and updated orderModel
*/
function getShippingRates(pincode,req) {
    var BasketMgr = require('dw/order/BasketMgr');
    var shippingMgr = require('dw/order/ShippingMgr');
    var collections = require('*/cartridge/scripts/util/collections');
    var currentBasket = BasketMgr.getCurrentBasket();
    var Transaction = require('dw/system/Transaction');
    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
    var ShippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
    var Locale = require('dw/util/Locale');
    var currentCustomer = req.currentCustomer.raw;
    var currentLocale = Locale.getLocale(req.locale.id);
    var OrderModel = require('*/cartridge/models/order');
    var weight = calculateTotalBasketWeight(currentBasket);
    var isZipCodeUpdated = false;
    if ('isZipCodeUpdated' in req.querystring && req.querystring.isZipCodeUpdated) {
        isZipCodeUpdated = req.querystring.isZipCodeUpdated;
    }
    var result = {};
    if (currentBasket && currentBasket.shipments[0].shippingAddress != null && !isZipCodeUpdated) {
        pincode = currentBasket.shipments[0].shippingAddress.postalCode;
    }

    var rates = getCourierServices(pincode, weight);
    var updatedRates = updateShippingSurgeCost(rates);
    var sortedRates = updatedRates.data.available_courier_companies.sort(function (a, b) {
        return a.rate - b.rate;
    });
    result.sortedRates = sortedRates;
    var rateCost = sortedRates[0];
    if(currentBasket && 'shipRocketCourierName' in currentBasket.custom && currentBasket.custom.shipRocketCourierName != null & !isZipCodeUpdated){
        sortedRates.forEach(function(sortedRate){
            if(sortedRate.courier_name == currentBasket.custom.shipRocketCourierName) {
                rateCost = sortedRate;
            }
        });
    }
    result.shipRocketCourierName = rateCost.courier_name;
    var courierName = rateCost.courier_name;
    var method = shippingMgr.getDefaultShippingMethod();
    // Apply placeholder shipping method
    var shippingMethods = shippingMgr.getAllShippingMethods();
    collections.forEach(shippingMethods,function(shippingMethod){
        if(courierName.includes(shippingMethod.displayName)) {
            method = shippingMethod;
            return;
        }
    });
    Transaction.wrap(function () {
        currentBasket.defaultShipment.setShippingMethod(method);
        ShippingHelper.selectShippingMethod(currentBasket.defaultShipment, method.ID);
    });
    if(rateCost.rate > 0) {
        Transaction.wrap(function () {
            currentBasket.custom.shipRocketCost = rateCost.rate;
            currentBasket.custom.shipRocketCourierName = rateCost.courier_name;
            COHelpers.recalculateBasket(currentBasket);
        });      
        if (currentBasket.shipments.length <= 1) {
            req.session.privacyCache.set('usingMultiShipping', false);
        }
        var usingMultiShipping = req.session.privacyCache.get('usingMultiShipping');
        var orderModel = new OrderModel(
            currentBasket,
            {
                customer: currentCustomer,
                usingMultiShipping: usingMultiShipping,
                shippable: true,
                countryCode: currentLocale.country,
                containerView: 'basket'
            }
        );
        result.orderModel = orderModel;
    }
    return result;
}

function updateShippingSurgeCost(rates) {
    var shippingMgr = require('dw/order/ShippingMgr');
    var collections = require('*/cartridge/scripts/util/collections');
    var shippingMethods = shippingMgr.getAllShippingMethods();
    rates.data.available_courier_companies.forEach(function(courier){
        var courierName = courier.courier_name;
        var rate = courier.rate;
        collections.forEach(shippingMethods,function(shippingMethod){
            var shippingCourierName = shippingMethod.displayName;
            if(courierName.includes(shippingCourierName) && 'shippingSurgeCost' in shippingMethod.custom && shippingMethod.custom.shippingSurgeCost > 0) {
                courier.rate = rate + shippingMethod.custom.shippingSurgeCost;
            }
        });
    });
    return rates; 
}

module.exports = {
    getShippingRates: getShippingRates,
    getOrderObject: getOrderObject,
    sendOrderDetails: sendOrderDetails,
    calculateTotalBasketWeight: calculateTotalBasketWeight,
    updateInventoryForBasketItems: updateInventoryForBasketItems
};