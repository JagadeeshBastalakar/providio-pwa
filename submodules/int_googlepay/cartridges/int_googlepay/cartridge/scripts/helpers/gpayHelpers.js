'use strict';

function getShippingCost(shippingMethod, shipment) {
    var ShippingMgr = require('dw/order/ShippingMgr');

    var shipmentShippingModel = ShippingMgr.getShipmentShippingModel(shipment);
    var shippingCost = shipmentShippingModel.getShippingCost(shippingMethod);

    return shippingCost.amount.value
}

function getIsSelected(shippingMethod, shipment) {
    var ShippingMgr = require('dw/order/ShippingMgr');

    var selectedShippingMethod = shipment.shippingMethod || ShippingMgr.getDefaultShippingMethod();
    var selectedShippingMethodID = selectedShippingMethod ? selectedShippingMethod.ID : null;

    return (selectedShippingMethodID && shippingMethod.ID === selectedShippingMethodID);
}

function getSurcharge(shippingMethod) {
    var ShippingMgr = require('dw/order/ShippingMgr');
    var BasketMgr = require('dw/order/BasketMgr');

    var collections = require('*/cartridge/scripts/util/collections');

    var productCost = 0;
    var basket = BasketMgr.getCurrentBasket();
    collections.map(basket.allProductLineItems, function (lineItem) {
        if (lineItem.product) {
            var productShippingModel = ShippingMgr.getProductShippingModel(lineItem.product);
            var productAmount = productShippingModel.getShippingCost(shippingMethod);
            if (productAmount) {
                productCost += productAmount.amount.value * lineItem.quantity;
            }
        }
    });
    return productCost;
}

function ShippingMethodModel(shippingMethod, shipment) {
    this.ID = shippingMethod ? shippingMethod.ID : null;
    this.displayName = shippingMethod ? shippingMethod.displayName : null;
    this.description = shippingMethod ? shippingMethod.description : null;
    this.estimatedArrivalTime = shippingMethod && shippingMethod.custom
        ? shippingMethod.custom.estimatedArrivalTime : null;
    this.default = shippingMethod ? shippingMethod.defaultMethod : null;

    // Mix in dynamically transformed properties
    if (shipment) {
        // Optional model information available with 'shipment' parameter
        var surchargeTotal = getSurcharge(shippingMethod);
        var shippingCost = getShippingCost(shippingMethod, shipment);
        this.shippingCost = surchargeTotal + shippingCost;
        this.selected = getIsSelected(shippingMethod, shipment);
    }
}

function getApplicableShippingMethods(shipment, address) {
    var ShippingMgr = require('dw/order/ShippingMgr');

    var collections = require('*/cartridge/scripts/util/collections');

    if (!shipment) return null;

    var shipmentShippingModel = ShippingMgr.getShipmentShippingModel(shipment);

    var shippingMethods;
    shippingMethods = shipmentShippingModel.getApplicableShippingMethods();

    // Filter out whatever the method associated with in store pickup
    var filteredMethods = { shippingModels: [] };
    collections.forEach(shippingMethods, function (shippingMethod) {
        if (!shippingMethod.custom.storePickupEnabled) {
            filteredMethods.shippingModels.push(new ShippingMethodModel(shippingMethod, shipment));
        }
    });
    filteredMethods.shippingMethods = shippingMethods;

    return filteredMethods;
}

// get applicable Shipping methods
function getShippingModels(basket) {
    var collections = require('*/cartridge/scripts/util/collections');

    var shipments = basket ? basket.getShipments() : null;

    var applicableShippingMethods = [];
    var address;

    if (!shipments) return [];

    if (basket.defaultShipment.shippingAddress == null) {
        address = null;
    }
    else {
        address = basket.defaultShipment.shippingAddress;
    }

    collections.map(shipments, function (shipment) {
        applicableShippingMethods.push(getApplicableShippingMethods(shipment, address));
    });
    return applicableShippingMethods;
}

/**
 * Provide Google Pay API with a payment amount, currency, and amount status
 *
 * @see {@link https://developers.google.com/pay/api/web/reference/request-objects#TransactionInfo|TransactionInfo}
 * @returns {object} transaction info, suitable for use as transactionInfo property of PaymentDataRequest
 */
function getGoogleTransactionInfo(basket) {
    return {
        displayItems: [
            {
                label: "Subtotal",
                type: "SUBTOTAL",
                price: basket.adjustedMerchandizeTotalNetPrice.value.toString()
            },
            {
                label: "Sales Tax",
                type: "TAX",
                price: basket.totalTax.value.toString()
            }
        ],
        countryCode: request.geolocation.countryCode,
        currencyCode: basket.currencyCode,
        totalPriceStatus: "FINAL",
        totalPrice: basket.merchandizeTotalNetPrice.value.toString(),
        totalPriceLabel: "Total"
    };
}

function getShippingOptionsAndCost(shippingInfo, basket, defaultShippingMethodID) {
    var PromotionMgr = require('dw/campaign/PromotionMgr');
    var Transaction = require('dw/system/Transaction');

    var formatCurrency = require('*/cartridge/scripts/util/formatting').formatCurrency;
    var collections = require('*/cartridge/scripts/util/collections');

    var shippingModels = shippingInfo.shippingModels;
    var shippingMethods = shippingInfo.shippingMethods;
    var shippingOptions = [];
    var shipmentCost = {};
    var defaultSelectedOptionId;

    var freeShippingMethodIDArray = [];
    // set each applicable shipping method to default shipment to get discount Plane.
    collections.forEach(shippingMethods, function (shippingMethod) {
        setShippingMethodID(basket, shippingMethod.ID);
        var discountPlan = PromotionMgr.getDiscounts(basket);
        var shippingMethodDiscounts = discountPlan.getShippingDiscounts(basket.defaultShipment);
        var shippingDiscountObject = collections.map(shippingMethodDiscounts, function (discount) {
            if (discount.type == 'Free' || 'FREE_SHIPPING') {
                if (!freeShippingMethodIDArray.includes(basket.defaultShipment.shippingMethodID)) {
                    freeShippingMethodIDArray.push(basket.defaultShipment.shippingMethodID);
                }
            }
        });
    });

    var price, priceLable;
    for (let shipment of shippingModels) {
        if (shipment.default) {
            defaultSelectedOptionId = shipment.ID;
        } else if (shipment.selected) {
            defaultSelectedOptionId = shipment.ID
        } else {
            defaultSelectedOptionId = shippingModels[0].ID;
        }
        if (freeShippingMethodIDArray.includes(shipment.ID)) {
            priceLable = formatCurrency(0, basket.currencyCode);
            price = 0.00.toString();
        }
        else {
            priceLable = formatCurrency(shipment.shippingCost, basket.currencyCode);
            price = shipment.shippingCost.toString();
        }
        shippingOptions.push({
            "id": shipment.ID,
            "label": shipment.displayName + ' - ' + priceLable,
            "description": shipment.estimatedArrivalTime
        });
        shipmentCost[shipment.ID] = (Math.round(price * 100)/100).toString();
    }
    shippingOptions.push(defaultSelectedOptionId);
    // // resets to default shipment.
    if (defaultSelectedOptionId) {
        Transaction.wrap(function () {
            setShippingMethodID(basket, defaultSelectedOptionId);
        });
    }
    return {
        shippingOptions: shippingOptions,
        shipmentCost: shipmentCost
    };
}

function retainOldBasket(req) {
    var result = { error: false, message: '' };
    if (req) {
        var removedProductsData = req.session.privacyCache.get('removedProductsData');
        var reqDummy = {
            form: {}
        };
        reqDummy.form.pidsObj = [];
        reqDummy.form.pidsObj.push(removedProductsData);
        if (!empty(JSON.parse(removedProductsData))) {
            result = addProduct(reqDummy);
        }
        req.session.privacyCache.set('removedProductsData', JSON.stringify([]));
    }
    return result;
}

function addProduct(req) {
    var Resource = require('dw/web/Resource');
    var BasketMgr = require('dw/order/BasketMgr');
    var URLUtils = require('dw/web/URLUtils');
    var Transaction = require('dw/system/Transaction');

    var CartModel = require('*/cartridge/models/cart');
    var ProductLineItemsModel = require('*/cartridge/models/productLineItems');
    var cartHelper = require('*/cartridge/scripts/cart/cartHelpers');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var collections = require('*/cartridge/scripts/util/collections');

    var currentBasket = BasketMgr.getCurrentOrNewBasket();
    var previousBonusDiscountLineItems = currentBasket.getBonusDiscountLineItems();
    var productId = req.form.pid;
    var childProducts = (Object.hasOwnProperty.call(req.form, 'childProducts')
        ? JSON.parse(req.form.childProducts)
        : []);
    var options = req.form.options ? JSON.parse(req.form.options) : [];
    var quantity;
    var result;
    var pidsObj;

    if (currentBasket) {
        Transaction.wrap(function () {
            if (!req.form.pidsObj) {
                quantity = parseInt(req.form.quantity, 10);
                result = cartHelper.addProductToCart(
                    currentBasket,
                    productId,
                    quantity,
                    childProducts,
                    options
                );
            } else {
                // product set
                pidsObj = JSON.parse(req.form.pidsObj);
                result = {
                    error: false,
                    message: Resource.msg('text.alert.addedtobasket', 'product', null)
                };

                pidsObj.forEach(function (PIDObj) {
                    quantity = parseInt(PIDObj.qty, 10);
                    var pidOptions = !empty(PIDObj.options) ? PIDObj.options : {};
                    var PIDObjResult = cartHelper.addProductToCart(
                        currentBasket,
                        PIDObj.pid,
                        quantity,
                        childProducts,
                        pidOptions
                    );
                    if (PIDObjResult.error) {
                        result.error = PIDObjResult.error;
                        result.message = PIDObjResult.message;
                    }
                });
            }
            if (!result.error) {
                cartHelper.ensureAllShipmentsHaveMethods(currentBasket);
                basketCalculationHelpers.calculateTotals(currentBasket);
            }
        });
    }

    var quantityTotal = ProductLineItemsModel.getTotalQuantity(currentBasket.productLineItems);
    var cartModel = new CartModel(currentBasket);

    var urlObject = {
        url: URLUtils.url('Cart-ChooseBonusProducts').toString(),
        configureProductstUrl: URLUtils.url('Product-ShowBonusProducts').toString(),
        addToCartUrl: URLUtils.url('Cart-AddBonusProducts').toString()
    };

    var newBonusDiscountLineItem =
        cartHelper.getNewBonusDiscountLineItem(
            currentBasket,
            previousBonusDiscountLineItems,
            urlObject,
            result.uuid
        );
    if (newBonusDiscountLineItem) {
        var allLineItems = currentBasket.allProductLineItems;
        collections.forEach(allLineItems, function (pli) {
            if (pli.UUID === result.uuid) {
                Transaction.wrap(function () {
                    pli.custom.bonusProductLineItemUUID = 'bonus'; // eslint-disable-line no-param-reassign
                    pli.custom.preOrderUUID = pli.UUID; // eslint-disable-line no-param-reassign
                });
            }
        });
    }

    var reportingURL = cartHelper.getReportingUrlAddToCart(currentBasket, result.error);

    return ({
        reportingURL: reportingURL,
        quantityTotal: quantityTotal,
        message: result.message,
        cart: cartModel,
        newBonusDiscountLineItem: newBonusDiscountLineItem || {},
        error: result.error,
        pliUUID: result.uuid,
        minicartCountOfItems: Resource.msgf('minicart.count', 'common', null, quantityTotal)
    });
}

// returns the list of bundeld product line items ID.
function getBundledProductLineItems(lineItem){
    var collections = require('*/cartridge/scripts/util/collections');
    var childProducts = [];
    collections.forEach(lineItem.bundledProductLineItems, function (bundledProduct) {
        childProducts.push({pid: bundledProduct.productID})
    });
    return childProducts;
}

function removeExistingProductsFromCart(req) {
    var BasketMgr = require('dw/order/BasketMgr');
    var URLUtils = require('dw/web/URLUtils');
    var Transaction = require('dw/system/Transaction');
    var Logger = require('dw/system/Logger');

    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var updateBasketResult = { error: true, msg: null, googleOrderInfo: null };
    var currentBasket = BasketMgr.getCurrentOrNewBasket();
    var removedProductsData = [];
    var bonusProductUUID = [];
    var mainProdItem;

    if (!currentBasket) {
        return removedProductsData;
    }

    var productLineItems = currentBasket.getAllProductLineItems();
    var bonusProductLineItems = currentBasket.bonusLineItems;

    for (var i = 0; i < productLineItems.length; i++) {
        var item = productLineItems[i];
        if (bonusProductLineItems && bonusProductLineItems.length > 0) {
            for (var j = 0; j < bonusProductLineItems.length; j++) {
                var bonusItem = bonusProductLineItems[j];
                if (bonusItem.productID === item.productID) {
                    bonusProductUUID.push(bonusItem.UUID);
                }
            }
        }
    }

    // remove products
    try {
        Transaction.wrap(function () {
            for (var i = 0; i < productLineItems.length; i++) {
                var item = productLineItems[i];
                var childProducts = []
                if (!bonusProductUUID.includes(item.UUID) && !item.bundledProductLineItem && item.product){
                    if(item.bundledProductLineItems.length) {
                        childProducts = getBundledProductLineItems(item);
                    }
                    removedProductsData.push({
                        pid: item.productID,
                        qty: item.quantity.value,
                        childProducts: childProducts,
                        options: []
                    });
                }
                currentBasket.removeProductLineItem(productLineItems[i]);
            }
            currentBasket.getDefaultShipment().setShippingMethod(null);
            basketCalculationHelpers.calculateTotals(currentBasket);
        });
    } catch (e) {
        Logger.error('Unable to Remove the Products from Cart' + e.message);
    }

    req.session.privacyCache.set('removedProductsData', JSON.stringify(removedProductsData));

    var addProductResult = addProduct(req);

    if (addProductResult.error) {
        retainOldBasket(req);
        updateBasketResult.msg = addProductResult.message;
    }
    else if (addProductResult.cart.valid.error) {
        updateBasketResult.msg = addProductResult.cart.valid.message;
    }
    else {
        updateBasketResult.error = false;
        updateBasketResult.googleOrderInfo = getGoogleOrderInfo(currentBasket);
    }
    updateBasketResult.addProductsToCartURL = URLUtils.url('Product-AddProductsToCart').toString();
    return updateBasketResult;
}

function getGoogleOrderInfo(basket) {
    var GooglePayModel = require('*/cartridge/models/googlepay');
    var defaultShippingMethod = basket.defaultShipment.shippingMethod;
    var shippingModels = getShippingModels(basket);
    var shippingOptionsAndCost = getShippingOptionsAndCost(shippingModels[0], basket, defaultShippingMethod.ID);

    var orderData = {};
    orderData.googlePaymentDataRequest = GooglePayModel.getGooglePaymentDataRequest(basket);
    orderData.shipmentsData = shippingOptionsAndCost;

    return orderData;
}

// This function is responsible to get the Google Payments Client information.
function getGooglePaymentsClient() {
    var corePreferences = require('*/cartridge/scripts/helpers/corePreferences');

    var orderData = {};
    orderData.merchantName = corePreferences.getPreference('Adyen_googlepay_merchantName') || '';
    orderData.merchantAccount = corePreferences.getPreference('Adyen_GooglePayMerchantID') || '';
    orderData.environment = corePreferences.getPreference('Adyen_GooglepayMode') || '';
    orderData.allowedCardNetworks = corePreferences.getPreference('googlepay_allowedCardNetworks') || '';
    orderData.allowedCardAuthMethods = corePreferences.getPreference('allowedCardAuthMethods') || '';
    orderData.countryCode = request.geolocation.countryCode;

    return orderData;
}

function setShippingAddress(currentBasket, req) {
    var Transaction = require('dw/system/Transaction');
    var Logger = require('dw/system/Logger');

    var address = req.querystring;
    var shipment = currentBasket.defaultShipment;
    var shippingAddress = shipment.shippingAddress;
    try {
        Transaction.wrap(function () {
            if (shippingAddress === null) {
                shippingAddress = shipment.createShippingAddress();
            }

            shippingAddress.setFirstName('');
            shippingAddress.setLastName('');
            shippingAddress.setAddress1('');
            shippingAddress.setAddress2('');
            shippingAddress.setCity(address['shippingAddress[locality]'] || '');
            shippingAddress.setPostalCode(address['shippingAddress[postalCode]'] || '');
            shippingAddress.setStateCode(address['shippingAddress[administrativeArea]'] || '');
            shippingAddress.setCountryCode(address['shippingAddress[countryCode]'] || '');
            shippingAddress.setPhone('');
        });

    } catch (e) {
        Logger.error('Error occurred when setting address:' + e);
    }
    return getShippingModels(currentBasket);
}

function setShippingMethodID(basket, ID) {
    var ShippingMgr = require('dw/order/ShippingMgr');
    var Transaction = require('dw/system/Transaction');

    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var collections = require('*/cartridge/scripts/util/collections');

    collections.forEach(basket.shipments, function (shipment) {
        var shipmentShippingModel = ShippingMgr.getShipmentShippingModel(shipment);
        var shippingMethods = shipmentShippingModel.getApplicableShippingMethods();
        collections.forEach(shippingMethods, function (method) {
            if (method.ID === ID) {
                Transaction.wrap(function () {
                    shipment.setShippingMethod(method);
                });
            }
        });
    });
    Transaction.wrap(function () {
        basketCalculationHelpers.calculateTotals(basket);
    });
}

module.exports = {
    getGooglePaymentsClient: getGooglePaymentsClient,
    getGoogleTransactionInfo: getGoogleTransactionInfo,
    getShippingModels: getShippingModels,
    getShippingOptionsAndCost: getShippingOptionsAndCost,
    removeExistingProductsFromCart: removeExistingProductsFromCart,
    setShippingAddress: setShippingAddress,
    setShippingMethodID: setShippingMethodID,
    retainOldBasket: retainOldBasket
}