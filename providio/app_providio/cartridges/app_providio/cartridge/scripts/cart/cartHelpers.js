'use strict';

var base = module.superModule;

function getBundleQtyAlreadyInCart(productId, lineItems, quantity) {
    var collections = require('*/cartridge/scripts/util/collections');

    var qtyAlreadyInCart = 0;

    collections.forEach(lineItems, function (item) {
        if (item && item.bundledProductLineItems.length > 0) {
            var bundleLineItemProducts = item.bundledProductLineItems[0];
            if (bundleLineItemProducts) {
                if (bundleLineItemProducts.parent.productID === productId) {
                    if (bundleLineItemProducts.quantityValue > 0 && bundleLineItemProducts.quantityValue <= 10 && qtyAlreadyInCart < 10) {
                        qtyAlreadyInCart = bundleLineItemProducts.quantityValue;
                    }
                }
            }
        }
    });
    return qtyAlreadyInCart;
}

function getExistingProductLineItemsInCart (product, productId, productLineItems, childProducts, options) {
    var matchingProductsObj = base.getMatchingProducts(productId, productLineItems);
    var matchingProducts = matchingProductsObj.matchingProducts;
    var productLineItemsInCart = matchingProducts.filter(function (matchingProduct) {
        return product.bundle
            ? base.allBundleItemsSame(matchingProduct.bundledProductLineItems, childProducts)
            : base.hasSameOptions(matchingProduct.optionProductLineItems, options || []);
    });

    if (matchingProducts && matchingProducts[0] && childProducts.length == 0 && productId == matchingProducts[0].productID) {
        productLineItemsInCart = [matchingProducts[0]];
    }

    return productLineItemsInCart;
}

function getExistingProductLineItemInCart(product, productId, productLineItems, childProducts, options) {
    return getExistingProductLineItemsInCart(product, productId, productLineItems, childProducts, options)[0];
}

/**
 * Adds a product to the cart. If the product is already in the cart it increases the quantity of
 * that product.
 * @param {dw.order.Basket} currentBasket - Current users's basket
 * @param {string} productId - the productId of the product being added to the cart
 * @param {number} quantity - the number of products to the cart
 * @param {string[]} childProducts - the products' sub-products
 * @param {SelectedOption[]} options - product options
 *  @return {Object} returns an error object
 */
function addProductToCart(currentBasket, productId, quantity, childProducts, options, storeId) {
    var ProductMgr = require('dw/catalog/ProductMgr');
    var Resource = require('dw/web/Resource');
    var Site = require('dw/system/Site');
    var productHelper = require('*/cartridge/scripts/helpers/productHelpers');

    var availableToSell;
    var defaultShipment = currentBasket.defaultShipment;
    var perpetual;
    var product = ProductMgr.getProduct(productId);
    var productInCart;
    var productLineItems = currentBasket.productLineItems;
    var productQuantityInCart;
    var quantityToSet;
    var optionModel = productHelper.getCurrentOptionModel(product.optionModel, options);
    var maxOrderQtySitePref = 'maxOrderQty' in Site.current.preferences.custom && !empty(Site.current.preferences.custom.maxOrderQty) ? Site.current.preferences.custom.maxOrderQty : '';
    var maxOrderQty = (product && ('maxOrderQuantity' in product.custom && !empty(product.custom.maxOrderQuantity)) ? product.custom.maxOrderQuantity : maxOrderQtySitePref);
    var totalQty = quantity + base.getQtyAlreadyInCart(productId, productLineItems);
    var totalBundleQty = quantity + getBundleQtyAlreadyInCart(productId, productLineItems, quantity);

    var result = {
        error: false,
        message: Resource.msg('text.alert.addedtobasket', 'product', null)
    };

    if (totalBundleQty > 10) {
        result.error = true;
        result.message = Resource.msgf(
            'error.alert.max.bundle.quantity.cannot.be.added',
            'product',
            null, maxOrderQty
        );
        return result;
    }

    if (!(totalQty <= maxOrderQty) && !empty(maxOrderQty)) {
        result.error = true;
        result.message = Resource.msgf(
            'error.alert.max.quantity.cannot.be.added',
            'product',
            null, maxOrderQty
        );
        return result;
    }

    var totalQtyRequested = 0;
    var canBeAdded = false;
    var productStoreInventory = null;
    var isPickupInStoreEnabled = Site.getCurrent().getCustomPreferenceValue('enableStorePickUp');
    if (isPickupInStoreEnabled && session.custom.storeId && storeId) {
        var StoreMgr = require('dw/catalog/StoreMgr');
        var ProductInventoryMgr = require('dw/catalog/ProductInventoryMgr');
        var store = StoreMgr.getStore(session.custom.storeId);
        var inventoryList = (store && store.custom.inventoryListId) ? ProductInventoryMgr.getInventoryList(store.custom.inventoryListId) : null;
        productStoreInventory = (inventoryList && inventoryList.getRecord(productId)) ? inventoryList.getRecord(productId).stockLevel.value : null;
    }

    if (product.bundle) {
        canBeAdded = base.checkBundledProductCanBeAdded(childProducts, productLineItems, quantity);
    } else {
        totalQtyRequested = quantity + base.getQtyAlreadyInCart(productId, productLineItems);
        perpetual = product.availabilityModel.inventoryRecord.perpetual;
        canBeAdded =
            (perpetual
                || totalQtyRequested <= product.availabilityModel.inventoryRecord.ATS.value
                || (productStoreInventory && productStoreInventory != null && productStoreInventory >= totalQtyRequested));
    }

    if (!canBeAdded) {
        result.error = true;
        result.message = Resource.msgf(
            'error.alert.selected.quantity.cannot.be.added.for',
            'product',
            null,
            product.availabilityModel.inventoryRecord.ATS.value,
            product.name
        );
        return result;
    }

    productInCart = getExistingProductLineItemInCart(product, productId, productLineItems, childProducts, options);

    if (productInCart && !empty(productInCart)) {
        productQuantityInCart = productInCart.quantity.value;
        quantityToSet = quantity ? quantity + productQuantityInCart : productQuantityInCart + 1;
        availableToSell = productInCart.product.availabilityModel.inventoryRecord.ATS.value;

        if (availableToSell >= quantityToSet || perpetual) {
            productInCart.setQuantityValue(quantityToSet);
            result.uuid = productInCart.UUID;
        } else {
            result.error = true;
            result.message = availableToSell === productQuantityInCart
                ? Resource.msg('error.alert.max.quantity.in.cart', 'product', null)
                : Resource.msg('error.alert.selected.quantity.cannot.be.added', 'product', null);
        }
    } else {
        var productLineItem;
        productLineItem = base.addLineItem(
            currentBasket,
            product,
            quantity,
            childProducts,
            optionModel,
            defaultShipment
        );

        result.uuid = productLineItem.UUID;
    }

    // Retention of Bopis for Pli if it is opted.
    if (isPickupInStoreEnabled && session.custom.storeId && storeId) {
        var store = StoreMgr.getStore(session.custom.storeId);
        var ShippingMgr = require('dw/order/ShippingMgr');
        var Transaction = require('dw/system/Transaction');
        var shippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
        var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');
        var defaultShipment = currentBasket.defaultShipment;
        var defaultShippingMethod = ShippingMgr.getDefaultShippingMethod();
        var defaultShippingMethodID = defaultShippingMethod.ID;
        var isMultiShippingEnabled = Site.getCurrent().getCustomPreferenceValue('enableMultiShipping');
        var productInventoryResult = getBopisInverntory(storeId, productId);
        if (productInventoryResult.productStoreInventory < 1 || productInventoryResult.productStoreInventory == null) {
            storeId = null;
        }
        if (isMultiShippingEnabled && isPickupInStoreEnabled) {
            var pickupShipment = currentBasket.getShipment('pickupInStore');
            var currentCurrency = session.currency.currencyCode;
            var storePickupID = storeHelpers.getStorePickupMethodID(currentCurrency);
            if (!pickupShipment) {
                Transaction.wrap(function () {
                    pickupShipment = currentBasket.createShipment('pickupInStore');
                    shippingHelper.selectShippingMethod(pickupShipment, storePickupID);
                    pickupShipment.custom.fromStoreId = session.custom.storeId;
                });
                storeHelpers.saveStoreAddressInShipment(pickupShipment);
            }
            var productLineItems = currentBasket.getProductLineItems();
            bopisShipment(productLineItems, productId, pickupShipment, currentBasket, defaultShippingMethodID, quantity, storeId, productInventoryResult);
        } else if (isPickupInStoreEnabled && currentBasket && productId) {
            setProductShipment(storeId, currentBasket, productLineItems, productId);
        }
    }

    return result;
}

function validateCustomQuantity(req) {
    var BasketMgr = require('dw/order/BasketMgr');
    var Resource = require('dw/web/Resource');
    var collections = require('*/cartridge/scripts/util/collections');

    var currentBasket = BasketMgr.getCurrentBasket();
    var errorMessage;
    var preferences = require('*/cartridge/config/preferences');
    var DEFAULT_MAX_ORDER_QUANTITY = preferences.maxOrderQty || 10;
    var customAvailableToSell = 0;

    if (!currentBasket) {
        return Resource.msg('error.cannot.update.product.quantity', 'cart', null);
    }

    var productId = req.querystring.pid;
    var updateQuantity = parseInt(req.querystring.quantity, 10);
    var uuid = req.querystring.uuid;
    var productLineItems = currentBasket.productLineItems;
    var matchingLineItem = collections.find(productLineItems, function (item) {
        return item.productID === productId && item.UUID === uuid;
    });
    var availableToSell = 0;

    var totalQtyRequested = 0;
    var qtyAlreadyInCart = 0;
    var minOrderQuantity = 0;
    var perpetual = false;
    var canBeUpdated = false;
    var bundleItems;

    if (matchingLineItem) {
        if (matchingLineItem.product.bundle) {
            bundleItems = matchingLineItem.bundledProductLineItems;
            canBeUpdated = collections.every(bundleItems, function (item) {
                var quantityToUpdate = updateQuantity *
                    matchingLineItem.product.getBundledProductQuantity(item.product).value;
                qtyAlreadyInCart = base.getQtyAlreadyInCart(
                    item.productID,
                    productLineItems,
                    item.UUID
                );
                totalQtyRequested = quantityToUpdate + qtyAlreadyInCart;
                availableToSell = item.product.availabilityModel.inventoryRecord.ATS.value;
                perpetual = item.product.availabilityModel.inventoryRecord.perpetual;
                minOrderQuantity = item.product.minOrderQuantity.value;
                customAvailableToSell = (perpetual) ? DEFAULT_MAX_ORDER_QUANTITY : availableToSell;
                if (!perpetual && availableToSell && DEFAULT_MAX_ORDER_QUANTITY < availableToSell) {
                    customAvailableToSell = DEFAULT_MAX_ORDER_QUANTITY;
                }
                var status = (totalQtyRequested <= customAvailableToSell) &&
                    (quantityToUpdate >= minOrderQuantity);

                if (!status) {
                    if (updateQuantity <= minOrderQuantity) {
                        errorMessage = Resource.msg('error.minimum.quantity', 'cart', null);
                    } else if (totalQtyRequested > customAvailableToSell) {
                        errorMessage = Resource.msgf(
                            'error.bundle.maximum.quantity',
                            'cart',
                            null,
                            item.productName,
                            customAvailableToSell
                        )
                    }
                }
            });
        } else {
            availableToSell = matchingLineItem.product.availabilityModel.inventoryRecord.ATS.value;
            perpetual = matchingLineItem.product.availabilityModel.inventoryRecord.perpetual;
            qtyAlreadyInCart = base.getQtyAlreadyInCart(
                productId,
                productLineItems,
                matchingLineItem.UUID
            );
            totalQtyRequested = updateQuantity + qtyAlreadyInCart;
            minOrderQuantity = matchingLineItem.product.minOrderQuantity.value;
            customAvailableToSell = (perpetual) ? DEFAULT_MAX_ORDER_QUANTITY : availableToSell;
            if (!perpetual && availableToSell && DEFAULT_MAX_ORDER_QUANTITY < availableToSell) {
                customAvailableToSell = DEFAULT_MAX_ORDER_QUANTITY;
            }
            canBeUpdated = (totalQtyRequested <= customAvailableToSell) &&
                (updateQuantity >= minOrderQuantity);
            if (!canBeUpdated) {
                if (customAvailableToSell == 0) {
                    errorMessage = Resource.msg('error.item.not.available', 'cart', null);
                } else if (updateQuantity <= minOrderQuantity) {
                    errorMessage = Resource.msg('error.minimum.quantity', 'cart', null);
                } else if (totalQtyRequested > customAvailableToSell) {
                    errorMessage = Resource.msgf(
                        'error.maximum.quantity',
                        'cart',
                        null,
                        customAvailableToSell
                    )
                }
            }
        }
    }
    if (!empty(errorMessage)) return errorMessage;
    return false;
}

/**
 * Creates a custom productList and move the basket items to list
 * And clear basket
 * @param {dw.order.Basket} currentBasket - Current users's basket
 * @param {dw.customer.Customer} currentCustomer - the associated Customer object
 */
function moveBasketItemsToProductList(currentBasket, customer) {
    var ProductListMgr = require('dw/customer/ProductListMgr');
    var ProductList = require('dw/customer/ProductList');
    var collections = require('*/cartridge/scripts/util/collections');
    var Transaction = require('dw/system/Transaction');

    var result = {
        error: false
    };

    try {
        // create a custom product list
        var cartItemsList = ProductListMgr.createProductList(customer, ProductList.TYPE_CUSTOM_1);
        cartItemsList.setName('userBasket');

        var productLineItems = currentBasket.getProductLineItems();
        var gcLineItems = currentBasket.getGiftCertificateLineItems();

        // create product in list using productLineItems
        collections.forEach(productLineItems, function (pli) {
            var product = pli.product;
            cartItemsList.createProductItem(product);
        });

        // Creating list of Gcli from current basket
        var gcItemsList = [];
        collections.forEach(gcLineItems, function (gcli) {
           var gcFormdata = {
                amount : gcli.grossPrice.value,
                recipientEmail: gcli.recipientEmail,
                recipient: gcli.recipientName,
                from: gcli.senderName,
                message: gcli.message,
                gcImageURL: gcli.custom.gcImageURL,
                scheduledDate: gcli.custom.scheduledDate
            }
            gcItemsList.push(gcFormdata);
        });
        // Storing the gcli Array using custom atribute in Productlist.
        Transaction.wrap(function () {
            cartItemsList.custom.gcLists = JSON.stringify(gcItemsList);
        });

        if (cartItemsList.items) {
            // clear basket details
            collections.forEach(productLineItems, function (pli) {
                currentBasket.removeProductLineItem(pli);
            });
            // Clearing the GcLineItem
            if (cartItemsList.custom.gcLists) {
                collections.forEach(gcLineItems, function (gc) {
                    currentBasket.removeGiftCertificateLineItem(gc);
                });
            }

            // remove payment instruments
            currentBasket.removeAllPaymentInstruments();

            // calculate the basket
            var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
            basketCalculationHelpers.calculateTotals(currentBasket);
        }
    } catch (e) {
        var Logger = require('dw/system/Logger');
        result.error = true;
        Logger.error('moveBasketItemsToProductList: exception occured = ' + e.message);
    }

    return result;
}

/**
 * @param {dw.order.Basket} currentBasket
 * @param {Object} gcli
 * @returns gclineitem
 * Creating gclineItem when user back to cart from buynow guest checlout flow, or places buynow Product being a guest user.
 */
function createGiftCert(currentBasket, gcli) {
    var Transaction = require('dw/system/Transaction');
    var giftCertificateLineItem;

    Transaction.wrap(function () {
        giftCertificateLineItem = currentBasket.createGiftCertificateLineItem(gcli.amount, gcli.recipientEmail);
        giftCertificateLineItem.setRecipientName(gcli.recipient);
        giftCertificateLineItem.setSenderName(gcli.from);
        giftCertificateLineItem.setMessage(gcli.message);
        if (gcli.gcImageURL && gcli.scheduledDate) {
            giftCertificateLineItem.custom.gcImageURL = gcli.gcImageURL || '';
            giftCertificateLineItem.custom.scheduledDate = gcli.scheduledDate || '';
        }
        return giftCertificateLineItem;
    });

    if (!giftCertificateLineItem) {
        return null;
    }

    return giftCertificateLineItem;
}

/**
 * @param {dw.order.Basket} currentBasket
 * @param {Object} gcli
 */
function addGcToCart(currentBasket, gcli) {
    var giftCertificateLineItem = createGiftCert(currentBasket, gcli);
    var result = {
        error: false,
    };
    if (empty(giftCertificateLineItem)) {
        result.error = true;
    }
    return result;
}

/**
 * Adds the items from list to basket
 * And delete the productList
 * @param {dw.order.Basket} currentBasket - Current users's basket
 * @param {dw.customer.Customer} currentCustomer - the associated Customer object
 * @param {dw.customer.ProductList} ProductList - the associated Customer productList
 */
function moveProductListItemsToBasket(currentBasket, customer, cartItemsList) {
    var collections = require('*/cartridge/scripts/util/collections');
    var result = {
        error: false
    };
    var addToCartResult;
    var gcAddToCartResult;
    try {
        collections.forEach(cartItemsList, function (list) {
            if (list.name == 'userBasket') {
                var listItems = list.items;
                var gcLists = JSON.parse(list.custom.gcLists);
                collections.forEach(listItems, function (listItem) {
                    var product = listItem.product;
                    var productID = product.ID;
                    var quantity = listItem.quantityValue;
                    // add this product to cart
                    addToCartResult = addProductToCart(currentBasket, productID, quantity, [], []);
                });
                if (gcLists.length > 0) {
                    for (var gcObj of gcLists){
                        // adding Gc to cart
                        gcAddToCartResult = addGcToCart(currentBasket, gcObj);
                    }
                }
            }
            if ((addToCartResult && !addToCartResult.error) || (gcAddToCartResult && !gcAddToCartResult.error) ) {
                var ProductListMgr = require('dw/customer/ProductListMgr');
                ProductListMgr.removeProductList(list);
            }
        });
    } catch (e) {
        var Logger = require('dw/system/Logger');
        result.error = true;
        Logger.error('moveBasketItemsToProductList: exception occured = ' + e.message);
    }

    return result;
}

/**
 * loop through the products and match the id
 * @param {dw.customer.ProductList} list - target productList
 * @param {string} pid - The product's id
 * @param {Object} config - configuration object
 * @return {boolean} - boolean based on if the pid exists with the productList
 */
function isItemExists(productList, pid, config) {
    var collections = require('*/cartridge/scripts/util/collections');
    var found = false;

    collections.forEach(productList, function (list) {
        var listItems = list.items;
        collections.forEach(listItems, function (item) {
            if (item.productID === pid) {
                found = item;
            }
        });
    });

    if (found && found.productOptionModel && config.optionId && config.optionValue) {
        var optionModel = found.productOptionModel;
        var option = optionModel.getOption(config.optionId);
        var optionValue = optionModel.getSelectedOptionValue(option);
        if (optionValue.ID !== config.optionValue) {
            var Transaction = require('dw/system/Transaction');
            try {
                Transaction.wrap(function () {
                    productList.removeItem(found);
                });
            } catch (e) {
                return found;
            }
            found = false;
        }
    }

    return found;
}

/**
 * Create a productItem for current productList
 * @param {dw.customer.ProductList} list - target productList
 * @param {dw.catalog.Product} apiProduct - The product object
 * @param {Object} config - configuration object
 * @return {boolean} - boolean based on if the product was added to the productList
 */

function createItemProductItemInList(list, apiProduct, config) {
    var created = false;
    var Transaction = require('dw/system/Transaction');

    Transaction.wrap(function () {
        var productlistItem = list.createProductItem(apiProduct);

        if (apiProduct.optionProduct) {
            var optionModel = apiProduct.getOptionModel();
            var option = optionModel.getOption(config.optionId);
            var optionValue = optionModel.getOptionValue(option, config.optionValue);

            optionModel.setSelectedOptionValue(option, optionValue);
            productlistItem.setProductOptionModel(optionModel);
        }

        productlistItem.setQuantityValue(config.qty);
        created = true;
    });

    return created;
}

/**
 * Add an Item to the current customers productList
 * @param {dw.customer.ProductList} list - target productList
 * @param {string} pid - The product's variation model
 * @param {Object} config - configuration object
 * @return {boolean} - boolean based on if the product was added to the productList
 */
function addItems(productList, pid, config, isNewList) {

    if (!productList) { return false; }

    var ProductMgr = require('dw/catalog/ProductMgr');
    var apiProduct = ProductMgr.getProduct(pid);

    var itemCreated = false;
    // if it is new list then create Item
    if (isNewList && apiProduct && config.qty) {
        itemCreated = createItemProductItemInList(productList, apiProduct, config);
    } else {
        // if list already present and then check the item exists and proceed to item creation
        var itemExist = isItemExists(productList, pid, config);
        if (!itemExist) {
            var collections = require('*/cartridge/scripts/util/collections');
            if (apiProduct && productList && config.qty) {
                try {
                    collections.forEach(productList, function (list) {
                        itemCreated = createItemProductItemInList(list, apiProduct, config);
                    })
                } catch (e) {
                    return itemCreated;
                }
            }
            return itemCreated;
        }
    }

    return itemCreated;
}

/**
 * Deletes the productList
 * @param {dw.customer.Customer} customer - current customer
 * @param {dw.customer.ProductList} list - target productList
 * @param {Object} config - configuration object
 */
function removeList(customer, productList, config) {
    // will need a check on the current customer before deleting the list
    var ProductListMgr = require('dw/customer/ProductListMgr');
    var Transaction = require('dw/system/Transaction');
    var collections = require('*/cartridge/scripts/util/collections');

    if (customer || config.mergeList) {
        collections.forEach(productList, function (list) {
            Transaction.wrap(function () {
                ProductListMgr.removeProductList(list);
            });
        });
    }
}

/**
 * move all of the products from listFrom to listTO, skipping items that already exists in listTo
 * @param {dw.customer.ProductList} listTo - the logged in users wishlist
 * @param {dw.customer.ProductList} listFrom - the wishlist from the guest customer
 * @param {Object} req - local request object
 * @param {Object} configObj - configuration object
 * @return {Array} - pids that where added to the list
 */
function mergeProductlists(listTo, listFrom, req, configObj, isNewList) {
    var productListHelper = require('*/cartridge/scripts/productList/productListHelpers');
    var collections = require('*/cartridge/scripts/util/collections');

    var result = {
        error: false,
        addedItems: []
    };
    var config;
    var pid;
    var isMerged = false;

    try {
        collections.forEach(listFrom, function (list) {
            if (list.name == 'userBasket') {
                var listItems = list.items;
                collections.forEach(listItems, function (listItem) {
                    config = {
                        optionId: null,
                        optionValue: null,
                        qty: listItem.quantityValue,
                        req: req,
                        type: configObj.type
                    };
                    if (listItem.product.optionProduct) {
                        var optionModel = listItem.product.getOptionModel();
                        var options = optionModel.getOptions().toArray();
                        var option;
                        options.forEach(function (optionObj) {
                            option = optionObj;
                        });

                        var apiOption = optionModel.getOption(option.ID);
                        var optionValue = optionModel.getSelectedOptionValue(apiOption);
                        config.optionId = apiOption.ID;
                        config.optionValue = optionValue.ID;
                    }
                    pid = listItem.product.ID;
                    if (addItems(listTo, pid, config, isNewList)) {
                        result.addedItems.push(pid);
                        isMerged = true;
                    }
                });
            }
        });

        // remove the fromList because items moved to new productList
        if (isMerged) {
            removeList(null, listFrom, { mergeList: true });
        }

        return result.addedItems;
    } catch (e) {
        var Logger = require('dw/system/Logger');
        result.error = true;
        Logger.error('moveBasketItemsToProductList: exception occured = ' + e.message);
    }

    return result;
}

/**
 * Fetching the product inventory in the store
 * @param {storeId} storeid - ID of the selected store
 * @param {string} productId - the productId of the product being added to the cart
 * @return {object} - product inventory and store inventory
 */
function getBopisInverntory(storeId, productId) {
    var result = {
        productStoreInventory: null,
        mInventoryList: null,
        mInventoryListID: null
    };
    if (session.custom.storeId) {
        var StoreMgr = require('dw/catalog/StoreMgr');
        var ProductInventoryMgr = require('dw/catalog/ProductInventoryMgr');

        var store = StoreMgr.getStore(storeId);
        result.mInventoryList = (store && store.custom.inventoryListId) ? ProductInventoryMgr.getInventoryList(store.custom.inventoryListId) : null;
        result.mInventoryListID = result.mInventoryList ? result.mInventoryList.ID : null;
        result.productStoreInventory = (result.mInventoryList && result.mInventoryList.getRecord(productId)) ? result.mInventoryList.getRecord(productId).stockLevel.value : null;

        return result;
    }
}

/**
 * Fetching the product inventory in the store
 * @param {string} storeId - ID of the selected store
 * @param {dw.order.Basket} currentBasket - Current users's basket
 * @param {string} productId - the productId of the product being added to the cart
 * @param {number} quantityPDP - the number of products to the cart
 * @param {string} defaultShippingMethodID - Id of the default shippingmethod in the basket
 * @param {dw.order.Shipment} pickupShipment - the storepickup Shipment object
 */
function bopisShipment(productLineItems, productId, pickupShipment, currentBasket, defaultShippingMethodID, quantityPDP, storeId, result) {
    var Transaction = require('dw/system/Transaction');
    var shippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
    var collections = require('*/cartridge/scripts/util/collections');

    collections.forEach(productLineItems, function (pli) {
        Transaction.wrap(function () {
            if (pli.productID != productId) {
                if (pli.custom.fromStoreId && pli.custom.fromStoreId != null && pickupShipment) {
                    pli.setShipment(pickupShipment);
                } else {
                    pli.setShipment(currentBasket.defaultShipment);
                    //Setting default shipping method in default shipment. If at any point default shipment is empty- pickup in store items, store shipping method(005) and address will be moved to default shipment later on checkout when ensure empty shipment is called.
                    shippingHelper.selectShippingMethod(currentBasket.defaultShipment, defaultShippingMethodID);
                }
            } else if (pli.productID === productId) {
                if (result && result.productStoreInventory && result.productStoreInventory != null && result.productStoreInventory >= quantityPDP && pli.custom.fromStoreId && pli.custom.fromStoreId != null) {
                    pli.setShipment(pickupShipment);
                } else {
                    pli.setShipment(currentBasket.defaultShipment);
                    //Setting default shipping method in default shipment. If at any point default shipment is empty- pickup in store items, store shipping method(005) and address will be moved to default shipment later on checkout when ensure empty shipment is called.
                    shippingHelper.selectShippingMethod(currentBasket.defaultShipment, defaultShippingMethodID);
                }
                pli.custom.fromStoreId = storeId;
                pli.productInventoryList = result.mInventoryList;
                pli.productInventoryListID = result.mInventoryListID;
            }
        });

    });
}

/**
 * Setting the shipment method to the products.
 * @param {string} storeid - ID of the selected store
 * @param {dw.order.Basket} currentBasket - Current users's basket
 * @param {string} productId - the productId of the product being added to the cart
 */
function setProductShipment(storeId, currentBasket, productLineItems, productId) {
    var ShippingMgr = require('dw/order/ShippingMgr');
    var StoreMgr = require('dw/catalog/StoreMgr');
    var ProductInventoryMgr = require('dw/catalog/ProductInventoryMgr');
    var Transaction = require('dw/system/Transaction');
    var shippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
    var collections = require('*/cartridge/scripts/util/collections');
    var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');

    var inventoryList = null;
            var inventoryListID = null;
            var shipment = currentBasket.defaultShipment;
            var defaultShippingMethod = ShippingMgr.getDefaultShippingMethod();
            var shippingMethodID = defaultShippingMethod.ID;
            if (storeId) {
                var store = StoreMgr.getStore(storeId);
                inventoryList = (store && store.custom.inventoryListId) ? ProductInventoryMgr.getInventoryList(store.custom.inventoryListId) : null;
                inventoryListID = inventoryList ? inventoryList.ID : null;
                if (inventoryList == null || inventoryListID == null) {
                    storeId = null;
                }
            }
            var currentCurrency = session.currency.currencyCode;
            var storePickupID = storeHelpers.getStorePickupMethodID(currentCurrency);
            collections.forEach(productLineItems, function (pli) {
                if (pli.productID === productId) {
                    Transaction.wrap(function () {
                        pli.custom.fromStoreId = storeId;
                        pli.productInventoryList = inventoryList;
                        pli.productInventoryListID = inventoryListID;
                        if (storeId) {
                            shippingMethodID = storePickupID;
                        }
                        shippingHelper.selectShippingMethod(shipment, shippingMethodID);
                    });
                }
            });
}

module.exports = {
    addProductToCart: addProductToCart,
    validateCustomQuantity: validateCustomQuantity,
    moveBasketItemsToProductList: moveBasketItemsToProductList,
    moveProductListItemsToBasket: moveProductListItemsToBasket,
    mergeProductlists: mergeProductlists,
    getExistingProductLineItemInCart: getExistingProductLineItemInCart,
    getExistingProductLineItemsInCart: getExistingProductLineItemsInCart,
    getBopisInverntory: getBopisInverntory,
    bopisShipment: bopisShipment,
    setProductShipment: setProductShipment
};

Object.keys(base).forEach(function (prop) {
    // eslint-disable-next-line no-prototype-builtins
    if (!module.exports.hasOwnProperty(prop)) {
        module.exports[prop] = base[prop];
    }
});
