'use strict';
var dirName = 'CSC';
var Logger = require('dw/system/Logger').getLogger('bulkorder', 'CSC');
var response = {
    error: false,
    message: []
};
/**
 * Upload CSV to wedav
 * @return {Object} - file/ upload error response
 */
function uploadCSV() {
    response.error = false;

    var File = require('dw/io/File');
    var formsFilesDirectory = File.IMPEX + File.SEPARATOR + dirName + File.SEPARATOR;
    var HttpParameterMap = request.getHttpParameterMap();
    var directory = new File(formsFilesDirectory);
    try {
        var files = HttpParameterMap.processMultipart((function (field, ct, oname) {
            return new File(directory.fullPath + '/' + field + '.csv');
        }));
        if (files) {
            var files = files.values();
            response.file = files[0];
        } else {
            response.error = true;
        }
    } catch (e) {
        response.error = true;
        response.message[response.message.length++] = 'File upload error';
    }

    return response;
}

/**
 * Validate CSV
 * @param {dw.io.File} file - file object
 * @return {Object} - validation response
 */
function validateCSV(file) {
    var line;
    var orderData = {};
    var shipments = [];
    var lineNumber = 1;
    var fileds = [];
    // Prepare CSV
    try {
        var importReader = new dw.io.FileReader(file);
        var importFileCsvReader = new dw.io.CSVStreamReader(importReader, ",", '"');
        while (line = importFileCsvReader.readNext()) {
            switch (lineNumber) {
                case 1:
                    // skip first row
                    break;
                case 2: // customer
                    orderData.customer = line[1];
                    break;
                case 3:
                    // skip third row
                    break;
                case 4:
                    // skip third row
                    break;
                case 5:
                    // skip third row
                    break;
                case 6:
                    // skip third row
                    break;
                case 7:
                    // skip third row
                    break;
                case 8:
                    // skip third row
                    break;
                case 9:
                    // skip third row
                    break;
                case 10:
                    // skip third row
                    break;
                case 11:
                    break;
                case 12: // Shipments header row
                    fileds = line;
                    break;
                default:
                    var data = {};
                    for (var i = 0; i < line.length; i++) {
                        var filed = fileds[i];
                        data[filed] = line[i];
                    }
                    shipments.push(data);
            }
            var lineNumber = lineNumber + 1;
        }
        importFileCsvReader.close();
    } catch (e) {
        response.error = true;
        response.message[response.message.length++] = 'Error while parsing CSC';
        Logger.error(response);
        return response;
    }
    orderData.flavours = fileds.slice(19, 46);
    orderData.shipments = shipments;
    response.orderData = orderData;
    var customerNo = session.customer.profile ? session.customer.profile.customerNo : '';
    if (!orderData.customer || !session.customer.authenticated || orderData.customer !== customerNo) {
        response.error = true;
        response.message[response.message.length++] = 'Customer not found/ not matching with the selected customer';
    }

    //TODO: address, products, shippingmethods
    if (orderData.shipments.length == 0) {
        response.error = true;
        response.message[response.message.length++] = 'No shipments found';
    }

    return response;
}

/**
 * Create signature box
 * @param {Objet} product - product object
 * @param {Objet} basket - Basket object
 * @param {Objet} Shipment - shipment
 */
function createSignatureBox(product, basket, shipment, orderdata) {
    var productMgr = require('dw/catalog/ProductMgr');
    // get signature box
    var signatureItemAPI = productMgr.getProduct(product.ItemSku);
    if(!signatureItemAPI || !signatureItemAPI.custom.hasFlavors || !signatureItemAPI.online || !signatureItemAPI.availabilityModel.inStock || !signatureItemAPI.priceModel.priceInfo) {
        response.message[response.message.length++] = product.ItemSku + ' Custom Box not found / is Offline / not in stock';
        return;
        // throw new Error(product.ItemSku + ' Custom Box not found');
    }
    var signatureLineItem = basket.createProductLineItem(product.ItemSku, shipment);
    if (signatureLineItem) {
        var customBoxItems = {};
        var allFlavoursQty = 0;
        signatureLineItem.setQuantityValue(Number(product.Qty));
        for (var i = 0; i < orderdata.flavours.length; i++) {
            var signatureItem = orderdata.flavours[i];
            if (signatureItem && product[signatureItem] != 0) {
                // load flavour product
                var LineItem = productMgr.getProduct(signatureItem);
                if (LineItem && LineItem.custom.isFlavor) {
                    allFlavoursQty += parseInt(product[signatureItem]);

                    customBoxItems[signatureItem] = {};
                    customBoxItems[signatureItem].ID = signatureItem;
                    customBoxItems[signatureItem].Name = LineItem.name;
                    customBoxItems[signatureItem].Quantity = product[signatureItem];
                }
                else {
                    response.message[response.message.length++] = signatureItem + ' flavor not found/ is not a flavor';
                    continue;
                }
            }
        };
        // qty should not more than allowed one
        if(allFlavoursQty > signatureItemAPI.custom.flavorQty)
            throw new Error(product.ItemSku + ' Custom Box max allowed qty exceeded');

        signatureLineItem.custom.customBoxItems = JSON.stringify(customBoxItems);
        signatureLineItem.custom.isCustomBox = true;
        signatureLineItem.custom.group = signatureItemAPI.custom.group || null;
        // add ribbon product
        var ribbonColor = productMgr.getProduct(product['Ribbon Color']);
        if (!ribbonColor || !ribbonColor.online)
            response.message[response.message.length++] = 'Ribbon Product ' + product['Ribbon Color'] + ' not found / is Offline ';
        else
            signatureLineItem.custom.ribbonItem = product['Ribbon Color'];

        // add transfer sheet products
        if(product['Transfer Sheet 1'] && product['Transfer Sheet 1'] != 0){
            var transferSheet1 = productMgr.getProduct(product['Transfer Sheet 1']);
            if (!transferSheet1 || !transferSheet1.online)
                response.message[response.message.length++] = 'Transfer Product ' + product['Transfer Sheet 1'] + ' not found / is Offline ';
            else
                signatureLineItem.custom.transferSheet1 = product['Transfer Sheet 1'];
        }
        if(product['Transfer Sheet 2'] && product['Transfer Sheet 2'] != 0){
            var transferSheet2 = productMgr.getProduct(product['Transfer Sheet 2']);
            if (!transferSheet2 || !transferSheet2.online)
                response.message[response.message.length++] = 'Transfer Product ' + product['Transfer Sheet 2'] + ' not found / is Offline ';
            else
                signatureLineItem.custom.transferSheet2 = product['Transfer Sheet 2'];
        }
    } else {
        response.message[response.message.length++] =  product.ItemSku + ' Custom Box not found ';
        return;
    }
}

/**
 * Create Shipping Address
 * @param {Objet} product - product object
 * @param {Objet} Shipment - shipment
 * @return {Object} - Shipping Address
 */
function createShippingAddress(product, shipment) {
    var shippingAddress = shipment.shippingAddress;
    if (!shippingAddress) {
        shippingAddress = shipment.createShippingAddress();
    }
    shippingAddress.setFirstName( (product['Recipient Name']).split(' ')[0] || '');
    shippingAddress.setLastName( (product['Recipient Name']).split(' ')[1] || '');
    shippingAddress.setAddress1(product['Street Line 1'] || '');
    shippingAddress.setAddress2(product['Street Line 2'] || '');
    shippingAddress.setCity(product['City'] || '');
    shippingAddress.setPostalCode(product['Zip'] || '');
    shippingAddress.setStateCode(product['State'] || '');
    shippingAddress.setCountryCode('US' || '');
    shippingAddress.setPhone(product['Phone'] || '');
    'email' in shippingAddress.custom ? shippingAddress.custom.email = product['Email'] : '';
    return shippingAddress;
}

/**
 * Update Shipping Method
 * @param {Objet} product - product object
 * @param {Objet} Shipment - shipment
 * @return {Object} - Error - In case shipping method not found
 */
function updateShippingMethod(product, shipment) {
    var Transaction = require('dw/system/Transaction');
    var ShippingMgr = require('dw/order/ShippingMgr');
    var shippingFound = false;
    var shipmentModel = ShippingMgr.getShipmentShippingModel(shipment);
    var applicableShippingMethods = shipmentModel.applicableShippingMethods;
    if (product.ShipServic) {
        var iterator = applicableShippingMethods.iterator();
        while (iterator.hasNext()) {
            var shippingMethod = iterator.next();
            if (shippingMethod.ID == product.ShipServic) {
                shipment.setShippingMethod(shippingMethod);
                Transaction.wrap(function(){
                    'deliveryDate' in shipment.custom ? shipment.custom.deliveryDate = new Date(product['ShipDate']) : '';
                });
                shippingFound = true;
                break;
            }
        }
    }
    if (!shippingFound) {
        throw new Error(product.ShipServic + ' Shipping method not found');
    }
}

/**
 * Load default shipping rates data for current Shipment
 * @returns {Array}
 */
const loadDefaultShippingRate = function (shipment) {
    var ShippingMgr = require('dw/order/ShippingMgr');
    var defaultShippingRates = [];
    var shippingMethodID = shipment.shippingMethodID;
    var shipmentShippingModel = ShippingMgr.getShipmentShippingModel(shipment);
    if(shipment.shippingMethod){
        var shippingCost = shipmentShippingModel.getShippingCost(shipment.shippingMethod);
        var shippingCostAmount = shippingCost.amount.value;

        var defaultShippingRate = {
            "sku": shippingMethodID,
            "rate": shippingCostAmount
        };

        defaultShippingRates.push(defaultShippingRate);
    }
    return defaultShippingRates;
};

/**
 * Update Shipping Method Rates
 * @param {Objet} product - product object
 * @param {Objet} basket - Basket object
 * @param {Objet} Shipment - shipment
 * @param {Objet} shippingAddress - shipment
 * @return {Object} - Error - In case shipping method not found
 */
function updateShippingRates(basket, shipment, shippingAddress) {
    var shippingRates = false;
    var defaultShippingRates = loadDefaultShippingRate(shipment);
    if (!(defaultShippingRates.length < 0)) {
        for(var availableService of defaultShippingRates) {
            if (availableService.sku === shipment.shippingMethodID) {
                var sli = shipment.getShippingLineItem(dw.order.ShippingLineItem.STANDARD_SHIPPING_ID);
                if (sli) {
                    sli.setPriceValue(availableService.rate);
                    sli.updateTax(0, new dw.value.Money(0, basket.currencyCode));
                    shippingRates = true;
                    break;
                }
            }
        }
    }
    if (!shippingRates) {
        throw new Error('Bad Address: '+ shippingAddress.fullName + " " + shippingAddress.address1 + " " + shippingAddress.city + " " + shippingAddress.stateCode + " " + shippingAddress.postalCode);
    }
}

/**
 * Create Shipment from CSV
 * @param {Objet} basket - Basket object
 * @param {Objet} orderdata - CSV data processed
 * @return {Object} - Error - In case of any error
 */
function createShipments(basket, orderdata) {
    var Transaction = require('dw/system/Transaction');
    var productMgr = require('dw/catalog/ProductMgr');
    response.error = false;

    try {
        Transaction.begin();
        // Very first shipment
        var shipment = basket.shipments[0];
        setShippingDetail(basket, shipment, orderdata.shipments[0]);

        if (orderdata.shipments.length > 0) {
            for (var i = 0; i < orderdata.shipments.length; i++) {
                var product = orderdata.shipments[i];
                if(!product['ItemSku'])
                    continue;

                if (i > 0 && (product['Street Line 1'] || product['City'] ||  product['State']) ) {
                    // Delete any empty shipment due to any error occured during process
                    if(shipment.productLineItems.length == 0 && !shipment.default){
                        if(basket.getShipment(shipment.ID)){
                            basket.removeShipment(shipment);
                            shipment = basket.createShipment('Shipment_' + i);
                            setShippingDetail(basket, shipment, product);
                        }
                    }

                    // create a new shipment and check if default is empty then no need to re-create a new one
                    if(shipment.productLineItems.length > 0 ){
                        shipment = basket.createShipment('Shipment_' + i);
                        setShippingDetail(basket, shipment, product);
                    }
                }
                //logic to handle custom box produt
                if( product['Total Pieces'] > 0 ){
                    createSignatureBox(product, basket, shipment, orderdata);
                    updateShippingRates(basket, shipment, shipment.shippingAddress);
                }
                else {
                    var APIProduct = productMgr.getProduct(product.ItemSku);
                    if (!APIProduct || !APIProduct.online || !APIProduct.availabilityModel.inStock || !APIProduct.priceModel.priceInfo) {
                        response.message[response.message.length++] = 'Product ' + product.ItemSku + ' product not found / is Offline / not in stock';
                        continue;
                    }
                    var productLineItem = basket.createProductLineItem(product.ItemSku, shipment);
                    if (!productLineItem){
                        response.message[response.message.length++] = product.ItemSku + ' product not found';
                        continue;
                    }
                    productLineItem.setQuantityValue(Number(product.Qty));
                    'ribbonItem' in productLineItem.custom ? productLineItem.custom.ribbonItem = product['Ribbon Color'] : null;
                    'group' in productLineItem.custom ? productLineItem.custom.group = ('group' in APIProduct.custom && APIProduct.custom.group || null) : null;

                    updateShippingRates(basket, shipment, shipment.shippingAddress);
                }
            }
            // in case of last shipment do check productLineItems
            if(shipment.productLineItems.length == 0 && !shipment.default){
                if(basket.getShipment(shipment.ID)){
                    basket.removeShipment(shipment);
                }
            }
        }
        Transaction.commit();
    } catch (e) {
        Transaction.rollback();
        response.error = true;
        response.message[response.message.length++] = 'Shipment creation error : ' + e.message;
        Logger.error(response);
    }
    return response;
}

/**
 * Add shipping information
 * @param {Objet} basket - Basket object
 * @param {Objet} shipment - shipment to process
 * @param {Objet} orderdata - CSV data processed
 * @return void
 */
function setShippingDetail(basket, shipment, product) {
    createShippingAddress(product, shipment);
    updateShippingMethod(product, shipment);

    //set gift message
    shipment.setGift(true);
    shipment.setGiftMessage(product["Gift Message: Be sure to sign who it's from!"]);
}

module.exports = {
    uploadCSV: uploadCSV,
    validateCSV: validateCSV,
    createShipments: createShipments,
    updateShippingRates: updateShippingRates
};
