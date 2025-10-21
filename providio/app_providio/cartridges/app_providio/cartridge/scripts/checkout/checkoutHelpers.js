'use strict';

var base = module.superModule;

var GC_SHIPMENT_NAME = 'GC-Shipment';

/**
 * This method Checks whether basket contains only GiftCertificate line items or not
 * @param {dw.order.Basket} currentBasket - The current basket
 * @returns {boolean} isOnlyGCLineItems - boolean value
 */

function basketHasOnlyGiftCertItems(currentBasket) {
    var isOnlyGCItems = false;

    if (!currentBasket) {
        return isOnlyGCItems;
    }

    // if basket has only GC Items
    if (currentBasket.getProductLineItems().size() == 0 && currentBasket.getGiftCertificateLineItems().size() >= 0) {
        isOnlyGCItems = true;
    }

    return isOnlyGCItems;
}

/**
 * This method copies the shipping address from default shipment to GC Shipment
 * @param {dw.order.OrderAddress} defaultShipmentAddress - Shipping Address of default Shipment
 * @param {dw.order.OrderAddress} gcShipmentAddress - Shipping Address of GC Shipment
 */
function copyDefaultShipmentAddressToGCShipment(defaultShipmentAddress, gcShipmentAddress) {
    gcShipmentAddress.setFirstName(defaultShipmentAddress.firstName);
    gcShipmentAddress.setLastName(defaultShipmentAddress.lastName);
    gcShipmentAddress.setAddress1(defaultShipmentAddress.address1);
    gcShipmentAddress.setAddress2(defaultShipmentAddress.address2);
    gcShipmentAddress.setCity(defaultShipmentAddress.city);
    gcShipmentAddress.setPostalCode(defaultShipmentAddress.postalCode);
    gcShipmentAddress.setStateCode(defaultShipmentAddress.stateCode);
    var countryCode = defaultShipmentAddress.countryCode.value ? defaultShipmentAddress.countryCode.value : '';
    gcShipmentAddress.setCountryCode(countryCode);
    gcShipmentAddress.setPhone(defaultShipmentAddress.phone);
}

/**
 * This method splits the gift certificate line items to another shipment from default shipment
 * @param {dw.order.Basket} currentBasket - Current basket
 * @param {dw.util.Collection} gclis - Gift Certificate line items in the basket
 */
function splitShipmentsIfGCExists(currentBasket, gclis) {
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var ShippingMgr = require('dw/order/ShippingMgr');
    var gcShipment = currentBasket.getShipment(GC_SHIPMENT_NAME) || currentBasket.createShipment(GC_SHIPMENT_NAME);
    if (gcShipment) {
        for (var i = 0; i < gclis.length; i++) {
            gclis[i].setShipment(gcShipment);
        }
        if (gcShipment.shippingLineItems && gcShipment.shippingLineItems.length > 0) {
            gcShipment.shippingLineItems[0].updateTax(0);
        }
        var gcShippingAddress = gcShipment.shippingAddress;
        if (!gcShippingAddress) {
            gcShippingAddress = gcShipment.createShippingAddress();
        }
        if ((currentBasket && currentBasket.defaultShipment && currentBasket.defaultShipment.shippingAddress && currentBasket.defaultShipment.shippingAddress.address1) && !gcShippingAddress.address1) {
            this.copyDefaultShipmentAddressToGCShipment(currentBasket.defaultShipment.shippingAddress, gcShippingAddress);
        }
        var defaultShippingMethod = ShippingMgr.getDefaultShippingMethod();
        if (defaultShippingMethod && !gcShipment.shippingMethod) {
            gcShipment.setShippingMethod(defaultShippingMethod);
        }
    }
}

/**
 * This method moves the gift certificate line items to the default shipment and deletes the GC Shipment if available
 * @param {dw.order.Basket} currentBasket - Current basket
 */
function deleteGCShipment(currentBasket) {
    var gcShipment = currentBasket.getShipment(GC_SHIPMENT_NAME);
    if (gcShipment && (currentBasket && currentBasket.defaultShipment)) {
        var defaulShipment = currentBasket.defaultShipment;
        var gclis = gcShipment.giftCertificateLineItems && gcShipment.giftCertificateLineItems.length > 0 ? gcShipment.giftCertificateLineItems : [];
        // moving the existing line items to default shipment before deleting the shipment
        for (var i = 0; i < gclis.length; i++) {
            gclis[i].setShipment(currentBasket.defaultShipment);
        }
        currentBasket.removeShipment(gcShipment);
    }
}

/**
 * Attempts to place the order
 * @param {dw.order.Order} order - The order object to be placed
 * @param {Object} fraudDetectionStatus - an Object returned by the fraud detection hook
 * @returns {Object} an error object
 */
function placeOrder(order, fraudDetectionStatus) {
    var Transaction = require('dw/system/Transaction');
    var OrderMgr = require('dw/order/OrderMgr');
    var Order = require('dw/order/Order');
    var Status = require('dw/system/Status');
    var giftCertHelper = require('*/cartridge/scripts/helpers/giftCertHelpers');

    var result = { error: false };

    try {
        Transaction.begin();
        var placeOrderStatus = OrderMgr.placeOrder(order);
        if (placeOrderStatus === Status.ERROR) {
            throw new Error();
        }

        if (fraudDetectionStatus.status === 'flag') {
            order.setConfirmationStatus(Order.CONFIRMATION_STATUS_NOTCONFIRMED);
        } else {
            order.setConfirmationStatus(Order.CONFIRMATION_STATUS_CONFIRMED);
        }

        order.setExportStatus(Order.EXPORT_STATUS_READY);

        // Email needs to be send once gift card is issued through OCAPI call

        order.getGiftCertificateLineItems().toArray().map(function (lineItem) {
            return giftCertHelper.createGiftCertificateFromLineItem(lineItem, order.getOrderNo());
        });

        Transaction.commit();
    } catch (e) {
        Transaction.wrap(function () { OrderMgr.failOrder(order, true); });
        result.error = true;
    }

    return result;
}

/**
 * Calculates the amount to be paid by a non-gift certificate payment instrument based on the given basket.
 * The function subtracts the amount of all redeemed gift certificates from the order total and returns this
 * value.
 * @param {dw.order.Basket} currentBasket - The current basket
 * @returns {dw.value.Money} The amount to be paid by a non-gift certificate payment instrument.
 */
function getNonGiftCertificateAmount(currentBasket) {
    var Money = require('dw/value/Money');
    // The total redemption amount of all gift certificate payment instruments in the basket.
    var giftCertTotal = new Money(0.0, currentBasket.getCurrencyCode());

    // Gets the list of all gift certificate payment instruments
    var gcPaymentInstrs = currentBasket.getGiftCertificatePaymentInstruments();
    var iter = gcPaymentInstrs.iterator();
    var orderPI = null;

    // Sums the total redemption amount.
    while (iter.hasNext()) {
        orderPI = iter.next();
        giftCertTotal = giftCertTotal.add(orderPI.getPaymentTransaction().getAmount());
    }

    // Gets the order total.
    var orderTotal = currentBasket.getTotalGrossPrice();

    // Calculates the amount to charge for the payment instrument.
    // This is the remaining open order total that must be paid.
    var amountOpen = orderTotal.subtract(giftCertTotal);

    // Returns the open amount to be paid.
    return amountOpen;
}

/**
 * @param {dw.order.Basket} currentBasket
 * Adjusting GC Payment Instrument
 */
function adjustGiftCertificatePaymentInstruments(currentBasket, giftCertificates) {
    var GiftCertificateMgr = require('dw/order/GiftCertificateMgr');
    var Transaction = require('dw/system/Transaction');
    //giftCertificates.sort(b.amount - a.amount);
    //Iterate through all the gift certificates and re-apply
    Transaction.wrap(function () {
        giftCertificates.forEach(function (giftCertificate) {
            var gc = GiftCertificateMgr.getGiftCertificateByCode(giftCertificate.giftCertificateID);
            var amount = getNonGiftCertificateAmount(currentBasket);
            if (amount > 0) {
                createGiftCertificatePaymentInstrument(currentBasket, gc);
            }
        });
    });
}

/**
 * @param {dw.order.Basket} currentBasket
 * @param {Object} gc
 */
function validateGiftCertificate(currentBasket, gc) {
    var isValidCard = false;
    if (!gc || !gc.isEnabled() || (gc.getStatus() === gc.STATUS_PENDING)) {// make sure exists
        isValidCard = false;
    } else if (gc.getStatus() === gc.STATUS_REDEEMED) {// make sure it has not been fully redeemed
        isValidCard = false;
    } else if (gc.balance.currencyCode !== currentBasket.getCurrencyCode()) {// make sure the GC is in the right currency
        isValidCard = false;
    } else {
        isValidCard = true;
    }
    return isValidCard;
}

/**
 * Sets the payment transaction amount
 * @param {dw.order.Basket} currentBasket - The current basket
 * @param {string} customerNumber - customerNumber if the user is registered else null
 * @returns {Object} an error object
 */
function calculatePaymentTransaction(currentBasket, customerNumber) {
    var PaymentInstrument = require('dw/order/PaymentInstrument');
    var SystemObjectMgr = require('dw/object/SystemObjectMgr');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var Transaction = require('dw/system/Transaction');
    var Money = require('dw/value/Money');

    var result = { error: false };
    var basketGiftCertificates = [];
    var customerGiftCertificates = [];

    if (customerNumber) {
        var giftCards = null;
        giftCards = SystemObjectMgr.querySystemObjects("GiftCertificate", "custom.customerNumber={0} and status!=3", null, customerNumber).asList();
        if (giftCards) {
            var collections = require('*/cartridge/scripts/util/collections');
            collections.forEach(giftCards, function (giftCard) {
                if (validateGiftCertificate(currentBasket, giftCard)) {
                    let giftCertificate = {
                        giftCertificateID: giftCard.giftCertificateCode,
                        amount: giftCard.getAmount().value
                    }
                    customerGiftCertificates.push(giftCertificate);
                }
            });
        }
    }

    // Gets all payment instruments for the basket.
    if (currentBasket.getPaymentInstruments().length > 0) {
        var iter = currentBasket.getPaymentInstruments().iterator();
        var paymentInstrument = null;
        var nonGCPaymentInstrument = null;
        var giftCertTotal = new Money(0.0, currentBasket.getCurrencyCode());
        // Locates a non-gift certificate payment instrument if one exists.
        while (iter.hasNext()) {
            paymentInstrument = iter.next();
            if (PaymentInstrument.METHOD_GIFT_CERTIFICATE.equals(paymentInstrument.getPaymentMethod())) {
                giftCertTotal = giftCertTotal.add(paymentInstrument.getPaymentTransaction().getAmount());
                let giftCertificate = {
                    giftCertificateID: paymentInstrument.giftCertificateCode,
                    amount: paymentInstrument.getPaymentTransaction().getAmount().value
                }
                basketGiftCertificates.push(giftCertificate);
                continue;
            }
            // Captures the non-gift certificate payment instrument.
            nonGCPaymentInstrument = paymentInstrument;
        }
        var orderTotal = currentBasket.totalGrossPrice;
        var nonGiftcertAmount = getNonGiftCertificateAmount(currentBasket);
        //If the gift card payment covers the order total and some non-gc payments available in basket then remove them.
        if (nonGiftcertAmount <= 0 && nonGCPaymentInstrument) {
            Transaction.wrap(function () {
                currentBasket.removePaymentInstrument(nonGCPaymentInstrument);
            });
        }
        //Remove all the gift certificates from basket
        basketGiftCertificates.forEach(function (giftCertificate) {
            removeGiftCertificatePaymentInstrument(currentBasket, giftCertificate.giftCertificateID);
        });
        //If gift certificate total is more than order total and then adjust the gc's only when basket contains physical products.
        var giftCertificates = !empty(customerGiftCertificates) ? customerGiftCertificates : basketGiftCertificates;
        if (currentBasket.productLineItems.size() > 0 && currentBasket.giftCertificateLineItems.size() === 0 && giftCertificates.length > 0) {
            adjustGiftCertificatePaymentInstruments(currentBasket, giftCertificates);
        }
    } else if (customerNumber) {
        if (currentBasket.productLineItems.size() > 0 && currentBasket.giftCertificateLineItems.size() === 0 && customerGiftCertificates.length > 0) {
            adjustGiftCertificatePaymentInstruments(currentBasket, customerGiftCertificates);
        }
    }
    //Recalculate the Payment Instruments
    for (var i = 0; i < currentBasket.paymentInstruments.length; i++) {
        var paymentInstrument = currentBasket.paymentInstruments[i];
        if (paymentInstrument.paymentMethod !== 'GIFT_CERTIFICATE') {
            var orderTotal = new Money(calculateNonGiftCertificateAmount(currentBasket).value, currentBasket.getCurrencyCode());
            Transaction.wrap(function () {
                paymentInstrument.paymentTransaction.setAmount(orderTotal);
            });
        }
    }

    //Calculate basket
    Transaction.wrap(function () {
        basketCalculationHelpers.calculateTotals(currentBasket);
    });
    return result;
}

/**
 * @param {*} lineItemCtnr
 * Calculating Non Gc Amount
 */
function calculateNonGiftCertificateAmount(lineItemCtnr) {
    var Money = require('dw/value/Money');
    var giftCertTotal = new Money(0.0, lineItemCtnr.currencyCode);
    var gcPaymentInstrs = lineItemCtnr.getGiftCertificatePaymentInstruments();
    var iter = gcPaymentInstrs.iterator();
    var orderPI = null;
    while (iter.hasNext()) {
        orderPI = iter.next();
        giftCertTotal = giftCertTotal.add(orderPI.getPaymentTransaction().getAmount());
    }
    var orderTotal = lineItemCtnr.totalGrossPrice;
    var amountOpen = orderTotal.subtract(giftCertTotal);
    return amountOpen;
}

/**
 * Removes a gift certificate payment instrument with the given gift certificate ID
 * from the basket.
 *
 * @transactional
 * @param {dw.order.Basket} currentBasket - current basket
 * @param {string} giftCertificateID - The ID of the gift certificate to remove the payment instrument for.
 */
var removeGiftCertificatePaymentInstrument = function (currentBasket, giftCertificateID) {
    var Transaction = require('dw/system/Transaction');
    // Iterates over the list of payment instruments.
    var gcPaymentInstrs = currentBasket.getGiftCertificatePaymentInstruments(giftCertificateID);
    var iter = gcPaymentInstrs.iterator();
    var existingPI = null;

    Transaction.wrap(function () {
        // Remove (one or more) gift certificate payment
        // instruments for this gift certificate ID.
        while (iter.hasNext()) {
            existingPI = iter.next();
            currentBasket.removePaymentInstrument(existingPI);
        }
    });
    return;
};

/**
 * Creates a gift certificate payment instrument from the given gift certificate ID for the basket. The
 * method attempts to redeem the current balance of the gift certificate. If the current balance exceeds the
 * order total, this amount is redeemed and the balance is lowered.
 *
 * @transactional
 * @param {dw.order.Basket} currentBasket - current basket
 * @param {dw.order.GiftCertificate} giftCertificate - The gift certificate.
 * @returns {dw.order.PaymentInstrument} The created PaymentInstrument.
 */
var createGiftCertificatePaymentInstrument = function (currentBasket, giftCertificate) {
    var Money = require('dw/value/Money');
    var PaymentMgr = require('dw/order/PaymentMgr');
    // Removes any duplicates.
    // Iterates over the list of payment instruments to check.
    var gcPaymentInstrs = currentBasket.getGiftCertificatePaymentInstruments(giftCertificate.getGiftCertificateCode()).iterator();
    var existingPI = null;

    // Removes found gift certificates, to prevent duplicates.
    while (gcPaymentInstrs.hasNext()) {
        existingPI = gcPaymentInstrs.next();
        currentBasket.removePaymentInstrument(existingPI);
    }

    // Fetches the balance and the order total.
    var balance = giftCertificate.getBalance();
    var orderTotal = currentBasket.totalNetPrice.add(currentBasket.totalTax);

    // Sets the amount to redeem equal to the remaining balance.
    var amountToRedeem = balance;

    // Since there may be multiple gift certificates, adjusts the amount applied to the current
    // gift certificate based on the order total minus the aggregate amount of the current gift certificates.
    var giftCertTotal = new Money(0.0, currentBasket.getCurrencyCode());

    // Iterates over the list of gift certificate payment instruments
    // and updates the total redemption amount.
    gcPaymentInstrs = currentBasket.getGiftCertificatePaymentInstruments().iterator();
    var orderPI = null;

    while (gcPaymentInstrs.hasNext()) {
        orderPI = gcPaymentInstrs.next();
        giftCertTotal = giftCertTotal.add(orderPI.getPaymentTransaction().getAmount());
    }

    // Calculates the remaining order balance.
    // This is the remaining open order total that must be paid.
    var orderBalance = orderTotal.subtract(giftCertTotal);

    // The redemption amount exceeds the order balance.
    // use the order balance as maximum redemption amount.
    if (orderBalance < amountToRedeem) {
        // Sets the amount to redeem equal to the order balance.
        amountToRedeem = orderBalance;
    }

    // Creates a payment instrument from this gift certificate.
    var gci = currentBasket.createGiftCertificatePaymentInstrument(giftCertificate.getGiftCertificateCode(), amountToRedeem);
    var paymentProcessor = PaymentMgr.getPaymentMethod(gci.paymentMethod).getPaymentProcessor();
    gci.paymentTransaction.setPaymentProcessor(paymentProcessor);
    var gcid = gci.getPaymentTransaction().getPaymentProcessor().ID;

    return gci;

};

/**
 * renders the Gift Card payment
 * @param {Object} req - The request object
 * @param {dw.order.Basket} currentBasket - The account model for the current customer
 * @param {Object} paymentForm - payment form
 * @returns {string|null} newly stored payment Instrument
 */
function getRenderedGCInstruments(req, currentBasket, paymentForm) {
    var Locale = require('dw/util/Locale');
    var OrderModel = require('*/cartridge/models/order');
    var AccountModel = require('*/cartridge/models/account');
    var renderTemplateHelper = require('*/cartridge/scripts/renderTemplateHelper');
    var usingMultiShipping = req.session.privacyCache.get('usingMultiShipping');
    var currentLocale = Locale.getLocale(req.locale.id);

    var basketModel = new OrderModel(
        currentBasket,
        { usingMultiShipping: usingMultiShipping, countryCode: currentLocale.country, containerView: 'basket' }
    );

    var accountModel = new AccountModel(req.currentCustomer);

    var context = {};
    context.order = basketModel;
    context.forms = { billingForm: paymentForm };
    context.customer = accountModel;

    // Get rid of this from top-level ... should be part of OrderModel???
    var currentYear = new Date().getFullYear();
    var creditCardExpirationYears = [];

    for (var j = 0; j < 10; j++) {
        creditCardExpirationYears.push(currentYear + j);
    }

    context.expirationYears = creditCardExpirationYears;

    return renderTemplateHelper.getRenderedHtml(context, 'checkout/billing/paymentOptions/giftCertificateContent');
}

/**
 * Determines a unique shipment ID for shipments in the current cart and the given base ID. The function appends
 * a counter to the base ID and checks the existence of the resulting ID. If the resulting ID is unique, this ID
 * is returned; if not, the counter is incremented and checked again.
 * @param {dw.order.Basket} currentBasket - The account model for the current customer
 * @param {string} baseID - The base ID.
 * @returns {string} Calculated shipment ID.
 */
var determineUniqueShipmentID = function (currentBasket, baseID) {
    var counter = 1;
    var shipment = null;
    var candidateID = baseID + '' + counter;

    while (shipment === null) {
        shipment = currentBasket.getShipment(candidateID);
        if (shipment) {
            // This ID is already taken, increment the counter
            // and try the next one.
            counter++;
            candidateID = baseID + '' + counter;
            shipment = null;
        } else {
            return candidateID;
        }
    }

    // Should never go here
    return null;
};

/**
 * Cleans the shipments of the current basket by putting all gift certificate line items to single, possibly
 * new, shipments, with one shipment per gift certificate line item.
 * @param {dw.order.Basket} currentBasket - The account model for the current customer
 * @transactional
 */
var updateGiftCertificateShipments = function (currentBasket) {
    var ArrayList = require('dw/util/ArrayList');
    // List of line items.
    var giftCertificatesLI = new ArrayList();

    // Finds gift certificates in shipments that have
    // product line items and gift certificate line items merged.
    var shipments = currentBasket.getShipments();

    for (var i = 0; i < shipments.length; i++) {
        var shipment = shipments[i];

        // Skips shipment if no gift certificates are contained.
        if (shipment.giftCertificateLineItems.size() === 0) {
            continue;
        }

        // Skips shipment if it has no products and just one gift certificate is contained.
        if (shipment.productLineItems.size() === 0 && shipment.giftCertificateLineItems.size() === 1) {
            continue;
        }

        // If there are gift certificates, add them to the list.
        if (shipment.giftCertificateLineItems.size() > 0) {
            giftCertificatesLI.addAll(shipment.giftCertificateLineItems);
        }
    }

    // Create a shipment for each gift certificate line item.
    for (var n = 0; n < giftCertificatesLI.length; n++) {
        var newShipmentID = determineUniqueShipmentID(currentBasket, 'Shipment #');
        giftCertificatesLI[n].setShipment(currentBasket.createShipment(newShipmentID));
    }
};

/**
 * Ensures that no shipment exists with 0 product line items
 * @param {Object} req - the request object needed to access session.privacyCache
 */
function ensureNoEmptyShipments(req) {
    var collections = require('*/cartridge/scripts/util/collections');
    var Transaction = require('dw/system/Transaction');
    var BasketMgr = require('dw/order/BasketMgr');

    Transaction.wrap(function () {
        var currentBasket = BasketMgr.getCurrentBasket();

        var iter = currentBasket.shipments.iterator();
        var shipment;
        var shipmentsToDelete = [];

        while (iter.hasNext()) {
            shipment = iter.next();
            if (shipment.productLineItems.length < 1 && shipmentsToDelete.indexOf(shipment) < 0) {
                if (shipment.default) {
                    // Cant delete the defaultShipment
                    // Copy all line items from 2nd to first
                    var altShipment = base.getFirstNonDefaultShipmentWithProductLineItems(currentBasket);
                    if (!altShipment) return;

                    // Move the valid marker with the shipment
                    var altValid = req.session.privacyCache.get(altShipment.UUID);
                    req.session.privacyCache.set(currentBasket.defaultShipment.UUID, altValid);

                    collections.forEach(altShipment.productLineItems,
                        function (lineItem) {
                            lineItem.setShipment(currentBasket.defaultShipment);
                        });

                    if (altShipment.shippingAddress) {
                        // Copy from other address
                        var AddressModel = require('*/cartridge/models/address');
                        var addressModel = new AddressModel(altShipment.shippingAddress);
                        base.copyShippingAddressToShipment(addressModel, currentBasket.defaultShipment);
                    } else {
                        // Or clear it out
                        currentBasket.defaultShipment.createShippingAddress();
                    }

                    if (altShipment.custom && altShipment.custom.fromStoreId && altShipment.custom.shipmentType) {
                        currentBasket.defaultShipment.custom.fromStoreId = altShipment.custom.fromStoreId;
                        currentBasket.defaultShipment.custom.shipmentType = altShipment.custom.shipmentType;
                    }

                    currentBasket.defaultShipment.setShippingMethod(altShipment.shippingMethod);
                    // then delete 2nd one
                    shipmentsToDelete.push(altShipment);
                } else if (shipment.giftCertificateLineItems.size() > 0) {
                    continue;
                } else {
                    shipmentsToDelete.push(shipment);
                }
            }
        }

        for (var j = 0, jj = shipmentsToDelete.length; j < jj; j++) {
            currentBasket.removeShipment(shipmentsToDelete[j]);
        }
    });
}

function getOrderEmail(basket) {
    return (basket && basket.customerEmail) || null;
}

/**
 * getOrderModel - this will execute if orderModel is not present in viewData
 * @param {dw.order.Basket} currentBasket - The current user basket
 * @param {Object} req - the request object needed to access session.privacyCache
 * @returns {Object} Order Model.
 */
function getOrderModel(currentBasket, req) {
    var Locale = require('dw/util/Locale');
    var OrderModel = require('*/cartridge/models/order');
    var usingMultiShipping = req.session.privacyCache.get('usingMultiShipping');
    if (usingMultiShipping === true && currentBasket.shipments.length < 2) {
        req.session.privacyCache.set('usingMultiShipping', false);
        usingMultiShipping = false;
    }

    var currentLocale = Locale.getLocale(req.locale.id);
    var basketModel = new OrderModel(
        currentBasket, {
        usingMultiShipping: usingMultiShipping,
        countryCode: currentLocale.country,
        containerView: 'basket'
    }
    );

    return basketModel;
}

/**
 * This Function sorts the list of countries alphabetical order based on the country's lable name.
 * Also default countries are listed at top.
 * @param {Object} unsortedCountryList
 * @returns Array
 */
function formFieldCountrySort(unsortedCountryList, countriesGroup) {
    if (unsortedCountryList) {
        var countryList = JSON.parse(JSON.stringify(unsortedCountryList));
        var defaultCountryList = [];
        countryList.sort(function (item1, item2) {
            const caseItem1 = item1.label.toUpperCase();
            const caseItem2 = item2.label.toUpperCase();
            if (caseItem1 < caseItem2) {
                return -1;
            }
            if (caseItem1 > caseItem2) {
                return 1;
            }
            return 0;
        });

        for (let i = countryList.length - 1; i >= 0; i--) {
            if (countriesGroup.includes(countryList[i].id)) {
                // Push the matching item to the new array
                defaultCountryList.push(countryList[i]);

                // Remove the matching item from the original array
                countryList.splice(i, 1);
            }
        }
        var sortedContriesList = {};
        sortedContriesList.sortedCountryList = defaultCountryList.concat(countryList);
        sortedContriesList.isValidCountriesGroup = defaultCountryList.length > 0;
        sortedContriesList.countriesGroupListCount = countriesGroup.length;
    }
    return sortedContriesList;
}

module.exports = {
    basketHasOnlyGiftCertItems: basketHasOnlyGiftCertItems,
    splitShipmentsIfGCExists: splitShipmentsIfGCExists,
    deleteGCShipment: deleteGCShipment,
    copyDefaultShipmentAddressToGCShipment: copyDefaultShipmentAddressToGCShipment,
    ensureNoEmptyShipments: ensureNoEmptyShipments,
    calculatePaymentTransaction: calculatePaymentTransaction,
    placeOrder: placeOrder,
    removeGiftCertificatePaymentInstrument: removeGiftCertificatePaymentInstrument,
    createGiftCertificatePaymentInstrument: createGiftCertificatePaymentInstrument,
    getRenderedGCInstruments: getRenderedGCInstruments,
    updateGiftCertificateShipments: updateGiftCertificateShipments,
    getOrderEmail: getOrderEmail,
    getOrderModel: getOrderModel,
    formFieldCountrySort: formFieldCountrySort
};

Object.keys(base).forEach(function (prop) {
    // eslint-disable-next-line no-prototype-builtins
    if (!module.exports.hasOwnProperty(prop)) {
        module.exports[prop] = base[prop];
    }
});
