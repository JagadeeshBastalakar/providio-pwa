/* global empty */
(function () {
    /**
     * Creates library for working with Basket
     *
     * @constructor
     * @this {Basket}
     */
    var Basket = function () {
        var self = this;
        var values = require('dw/value');
        var PaymentManager = require('dw/order/PaymentMgr');

         /**
         * Calculate non-gift certificate amount
         *
         * @param {dw.order.Basket}  basket Basket
         * @returns {dw.value.Money} money object
         */
        self.calculateNonGiftCertificateAmount = function (basket) {
            var basketTotal = basket.getTotalGrossPrice();
            var giftCertTotal = new values.Money(0.0, basket.currencyCode);
            var giftCertificatePaymentInstrs = basket.getGiftCertificatePaymentInstruments().iterator();

            while (!empty(giftCertificatePaymentInstrs) && giftCertificatePaymentInstrs.hasNext()) {
                var orderPI = giftCertificatePaymentInstrs.next();
                giftCertTotal = giftCertTotal.add(orderPI.getPaymentTransaction().getAmount());
            }

            return basketTotal.subtract(giftCertTotal);
        };

        /**
         * Create Razorpay payment instrument
         *
         * @param {dw.order.Basket}  basket Basket
         * @returns {dw.order.PaymentInstrument} payment instrument
         */
        self.createPaymentInstrument = function (basket) {
            self.removePaymentInstrument(basket);
            var amount = self.calculateNonGiftCertificateAmount(basket);
            basket.createPaymentInstrument('RazorPay', amount);
            return basket;
        };

        self.updatePaymentInstrument = function (basket) {
            const paymentTransaction = basket.paymentInstrument.paymentTransaction
            var paymentMethodId = 'RazorPay'
            if (!paymentTransaction.getPaymentProcessor() && paymentMethodId == 'RazorPay') {
                var processor = PaymentManager.getPaymentMethod(paymentMethodId).getPaymentProcessor();
                if (processor) {
                    paymentTransaction.setPaymentProcessor(processor);
                }
            }
        };

        /**
         * Remove Razorpay payment instrument
         *
         * @param {dw.order.Basket}  basket Basket
         */
        self.removePaymentInstrument = function (basket) {
            var paymentInstruments = basket.getPaymentInstruments('RazorPay').iterator();

            while (!empty(paymentInstruments) && paymentInstruments.hasNext()) {
                var paymentInstrument = paymentInstruments.next();
                basket.removePaymentInstrument(paymentInstrument);
            }
        };

    };

    module.exports = new Basket();
}());
