'use strict';

$(document).ready(function () {

    $('body').on('ga:event', function (e, info) {
        var data = info.data;
        var callbackFunction = info.callback;

        // push the event
        if (typeof window.gtag !== 'undefined' && callbackFunction) {
            events[callbackFunction](data);
        }
    });

    // product click on PLP
    $('body').on('click', '.product-tile .image-container', function () {
        $('body').trigger('ga:event', {
            callback: 'selectItem',
            data: this.closest('.product-tile')
        });
    });
    // PLP ViewItemList
    if ($('.page').data('action') == 'Search-Show') {
        setTimeout(function () {
            $('body').trigger('ga:event', {
                callback: 'viewItemList'
            });
        }, 1000);
    }
    // PDP View
    if ($('.page').data('action') == 'Product-Show') {
        setTimeout(function () {
            $('body').trigger('ga:event', {
                callback: 'viewItemDetails'
            });
        }, 500);
    }
    // Cart Page
    if ($('.page').data('action') == 'Cart-Show') {
        $('body').trigger('ga:event', {
            callback: 'viewCart'
        });
    }
    // Checkout Begin
    if ($('.page').data('action') == 'Checkout-Begin') {
        $('body').trigger('ga:event', {
            callback: 'beginCheckout'
        });
    }
    // Order Confirmation Page
    if ($('.page').data('action') == 'Order-Confirm') {
        $('body').trigger('ga:event', {
            callback: 'orderConfiramtion'
        });
    }
    // quick view and PDP promotions section
    $('body').on('click', '.pdp-promotion', function (e) {
        $('body').trigger('ga:event', {
            callback: 'selectPromotion',
            data: this.closest('.pdp-promotion-block')
        });
    });
});

var events = {

    /**
     * Call this function when a user clicks on a product link in PLP page
     */
    selectItem: function (productObj) {
        var product = $(productObj).data('gtmdata');
        var list = {};

        // return if product data found
        if (!product) {
            return;
        }
        // add product index
        product.index = Number($(productObj).closest('.product').attr('data-position'));

        // add item_list_name and item_list_id
        if (window.location.search.indexOf('q=') > -1) {
            list.item_list_name = 'Search Results';
            list.item_list_id = 'search_results';
        } else {
            list.item_list_name = 'Category Pages';
            list.item_list_id = 'category_pages';
        }
        product.item_list_name = list.item_list_name;
        product.item_list_id = list.item_list_id;

        gtag("event", "select_item", {
            item_list_id: list.item_list_id,
            item_list_name: list.item_list_name,
            items: [product]
        });
    },

    /**
     * Call this function when a user views product listing page.
     */
    viewItemList: function () {
        var items = [];
        var list = {};
        var productTiles = $('.product-grid').find('.product-tile');

        // add list ID and Name
        if (window.location.search.indexOf('q=') > -1) {
            list.item_list_name = 'Search Results';
            list.item_list_id = 'search_results';
        } else {
            list.item_list_name = 'Category Pages';
            list.item_list_id = 'category_pages';
        }
        $.each(productTiles, function (i, productObj) {
            var index = (i + 1).toString();
            var product = $(productObj).data('gtmdata');
            if (product) {
                product.index = Number(index);
                product.item_list_name = list.item_list_name;
                product.item_list_id = list.item_list_id;
                items.push(product);
                $(productObj).closest('.product').attr('data-position', index);
            }
        });
        gtag("event", "view_item_list", {
            item_list_id: list.item_list_id,
            item_list_name: list.item_list_name,
            items: items
        });
    },

    /**
     * Call this function when a user opens quick view.
     */
    viewItem: function () {
        var product = $('.product-quickview').data('gtmdata');

        // return if product data found
        if (!product) {
            return;
        }

        gtag("event", "view_item", {
            currency: product.currency,
            value: (product.price - product.discount),
            items: [product]
        });
    },

    /**
     * Call this function When the user adds a product to their wishlist
     */
    addToWishlist:function (obj) {
        var lineItem = obj.data;
        var affiliation = $('.gaAffiliation').val();
        var currency = $('.gaCurrency').val();

        // return if no line item found
        if (!lineItem) {
            return;
        }

        gtag("event", "add_to_wishlist", {
            currency: currency,
            value: lineItem.price,
            items: lineItem
        });
    },

    /**
     * Call this function when a user opens PDP.
     */
    viewItemDetails: function () {
        var product = $('.product-detail').data('gtmdata');

        // return if no product data found
        if (!product) {
            return;
        }
        if ($('.page').data('action') == 'Product-Show') {
            product.item_list_id = 'pdp';
            product.item_list_name = 'PDP';
        }
        // To show current product quantity when updated from PLP
        product.quantity = ($('.quantity-select').length && $('.quantity-select').val()) || '1';

        gtag("event", "view_item", {
            currency: product.currency,
            value: (product.price - product.discount).toFixed(2),
            items: [product]
        });
    },

    /**
     * Call this function When the user adds a product to their shopping cart
     */
    addToCart: function (obj) {
        var data = obj.response;
        var pid = obj.form.pid;
        var qty = obj.form.quantity;
        var lineItem;
        var affiliation = $('.gaAffiliation').val();
        var currency = $('.gaCurrency').val();

        for (var i = 0; i < data.cart.items.length; i++) {
            if (data.cart.items[i].id === pid) {
                lineItem = data.cart.items[i];
                break;
            }
        }

        // return if no lineitem found
        if (!lineItem) {
            return;
        }

        var gCategory = '';
        if (lineItem.category) {
            gCategory = lineItem.category;
        } else if ('ele' in obj && obj.ele) {
            gCategory = $(obj.ele).data('gtmdata') ? $(obj.ele).data('gtmdata').item_category : '';  // To have it in the closest div element
        } else {
            if ($('.product-tile').data('gtmdata')) {
                gCategory = $('.product-tile').data('gtmdata').item_category;
            } else if ($('.product-detail').data('gtmdata')) {
                gCategory = $('.product-detail').data('gtmdata').item_category;
            }
        }

        var productObj = {
            'item_name': lineItem.productName,
            'item_id': lineItem.id,
            'affiliation': affiliation,
            'currency' : currency,
            'item_brand': lineItem.brand,
            'item_category': gCategory,
            'price': lineItem.price.sales.decimalPrice,
            'quantity': qty
        };
        if (lineItem.variationAttributes) {
            lineItem.variationAttributes.forEach(function (va) {
                if (va.id === 'color') {
                    if (va.values) {
                        va.values.forEach(function (colorVal) {
                            productObj.item_variant = colorVal.displayValue;
                        });
                    } else {
                        productObj.item_variant = va.displayValue;
                    }
                }
            });
        }
        if ($('.page').data('action') == 'Product-Show') {
            productObj.item_list_id = 'pdp';
            productObj.item_list_name = 'PDP';
        }

        var listPrice = (lineItem.price.list ? (lineItem.price.list.decimalPrice ? lineItem.price.list.decimalPrice : lineItem.price.list.max.decimalPrice) : '');
        var salePrice = (lineItem.price.sales ? (lineItem.price.sales.decimalPrice ? lineItem.price.sales.decimalPrice : lineItem.price.sales.max.decimalPrice) : '');
        productObj['price'] = (listPrice ? listPrice : (salePrice ? salePrice : ''));
        // add discount Price
        var discountPrice = '';
        if (listPrice && salePrice) {
            discountPrice = Math.round((listPrice - salePrice) * 100) / 100;
        }

        productObj['discount'] = discountPrice;
        gtag("event", "add_to_cart", {
            currency: currency,
            value: productObj.price,
            items: [productObj]
        });
    },

    /**
     * Call this function when a user clicks on a promotion of quick view or PDP
     * The select_promotion event is sent when the user clicks or selects one of the promotions they viewed.
     */
    selectPromotion: function (promo) {
        var items = [];
        var pmId = $(promo).attr('data-pmid');
        var pmName = $(promo).attr('data-pmName');
        var product = JSON.parse($(promo).closest('.product-detail').attr('data-gtmdata'));

        // return if product data found
        if (!product && !pmId) {
            return;
        }
        // add list details
        var dataAction = $('.page').attr('data-action');
        var pageType = 'pdp';

        // Setting the source/page value.
        if (dataAction && dataAction == 'Search-Show') {
            pageType = 'plp';
        } else if (dataAction && dataAction == 'Cart-Show') {
            pageType = 'cart';
        }
        product.index = product.index || (($(promo).closest('.product').length && Number($(promo).closest('.product').attr('data-position'))) || '');
        product['item_list_id'] = pageType;
        product['item_list_name'] = pageType.toUpperCase();

        gtag("event", "select_promotion", {
            creative_name: '',
            creative_slot: '',
            promotion_id: pmId,
            promotion_name: pmName,
            items: [product]
        });
    },

    /**
     * Call this function When the user views shopping cart
     */
    viewCart: function () {
        var cartObject = $('.gaCartData').data('gtmdata');
        // return if no cart data found
        if (!cartObject) {
            return;
        }

        gtag("event", "view_cart", {
            currency: cartObject.currency,
            value: cartObject.price,
            items: cartObject.items
        });
    },

    /**
     * Call this function when the user removes a product from their shopping cart
     */
    removeFromCart: function (data) {
        var items = [];
        var productTiles = $('.product-info');
        var productLineItems = $('.product-line-item-details');
        var price = '';
        var currency = '';

        // for cart page
        $.each(productTiles, function (i, productObj) {
            var product = $(productObj).attr('data-gtmdata'); // attr() is used to fetch the appropriate gtm data on selection of variants on PDP.
            product = product && JSON.parse(product); // Doing Null check before parsing the GTM data.
            if (product && product.item_id == data.pid) {
                price = product.price;
                currency = product.currency;
                product.index = product.index || ($(productObj).closest('.product').length && Number($(productObj).closest('.product').attr('data-position')) || '');
                items.push(product);
                return false;
            }
        });
        // for minicart
        $.each(productLineItems, function (i, productObj) {
            var product = $(productObj).data('gtmdata');
            if (product && product.item_id == data.pid) {
                price = product.price;
                currency = product.currency;
                product.index = product.index || ($(productObj).closest('.product').length && Number($(productObj).closest('.product').attr('data-position')) || '');
                items.push(product);
                return false;
            }
        });

        gtag("event", "remove_from_cart", {
            currency: currency,
            value: price,
            items: items
        });
    },

    /**
     * Call this function When the user visits checkout
     */
    beginCheckout: function () {
        var checkoutObject = $('.gaCartData').data('gtmdata');
        // return if no cart data found
        if (!checkoutObject) {
            return;
        }

        gtag("event", "begin_checkout", {
            currency: checkoutObject.currency,
            value: checkoutObject.price,
            items: checkoutObject.items
        });
    },

    /**
     * Call this function when the user enters their personal details correctly and clicks on the confirm address button without any errors
     */
    shippingSubmit: function (data) {
        var items = [];
        var productTiles = $('.product-line-item-details');
        var currency = '';

        $.each(productTiles, function (i, productObj) {
            var product = $(productObj).data('gtmdata');
            if (product) {
                currency = product.currency;
                items.push(product);
            }
        });

        gtag("event", "add_shipping_info", {
            currency: currency,
            value: data.order.priceTotal,
            shipping_tier: data.order.shipping[0].selectedShippingMethod.displayName,
            coupon : '',
            items: items
        });
    },

    /**
     * Call this function when the user has selected a payment method during the checkout
     */
    submitPayment: function (data) {
        var items = [];
        var productTiles = $('.product-line-item-details');
        var currency = '';

        $.each(productTiles, function (i, productObj) {
            var product = $(productObj).data('gtmdata');
            if (product) {
                currency = product.currency;
                items.push(product);
            }
        });

        var paymentMethodUsed = [];
        var selectedPaymentInstruments = data.order.billing.payment.selectedPaymentInstruments;

        selectedPaymentInstruments.forEach(function (paymentInstrument) {
            if (paymentInstrument.type) {
                paymentMethodUsed.push(paymentInstrument.type);
            } else {
                paymentMethodUsed.push(paymentInstrument.selectedAdyenPM);
            }
        });
        paymentMethodUsed = paymentMethodUsed.join(',');

        gtag("event", "add_payment_info", {
            currency: currency,
            value: data.order.priceTotal,
            payment_type: paymentMethodUsed,
            coupon : '',
            items: items
        });
    },

    /**
     * Call this function when the user reached to order confirmation page
     */
    orderConfiramtion: function (data) {
        var purchaseObject = $('.gaCartData').data('gtmdata');
        // return if no cart data found
        if (!purchaseObject) {
            return;
        }

        gtag("event", "purchase", {
            transaction_id: purchaseObject.transaction_id,
            affiliation: purchaseObject.affiliation,
            value: purchaseObject.value,
            tax: purchaseObject.tax,
            shipping: purchaseObject.shipping,
            currency: purchaseObject.currency,
            coupon: purchaseObject.coupon,
            items: purchaseObject.items
        });
    },

    /**
     * call this function when user logged-in to the site.
     */
    login: function () {
        gtag("event", "login", {
            method: "SFCC"
        });
    }
};
