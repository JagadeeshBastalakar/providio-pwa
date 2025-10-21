var OrderMgr = require("dw/order/OrderMgr");
var GiftCertificateMgr = require("dw/order/GiftCertificateMgr");

exports.redeemGiftCertificate = function () {
    var orderId = request.httpParameterMap.c_orderId.stringValue;
    if (!orderId) {
        // Return error response if orderId is missing
        response.setStatus(400);
        response.setContentType("application/json");
        response.getWriter().write(
            JSON.stringify({
                error: "Missing orderId parameter",
            }),
        );
        return;
    }
    // Get the order using the retrieved orderId
    var order = OrderMgr.getOrder(orderId);
    if (!order) {
        // Return error response if order is not found
        response.setStatus(404);
        response.setContentType("application/json");
        response.getWriter().write(
            JSON.stringify({
                error: "Order not found",
            }),
        );
        return;
    }

    // Create a successful response with orderId
    response.setStatus(200);
    response.setContentType("application/json");
    response.getWriter().write(
        JSON.stringify({
            orderId: order.getOrderNo(), // Assuming you want to return the order number
            message: "Gift certificate redemption initiated",
        }),
    );

    if (order.giftCertificatePaymentInstruments.length > 0) {
        var gcPI;
        for (var i = 0; i < order.giftCertificatePaymentInstruments.length; i++) {
            gcPI = order.giftCertificatePaymentInstruments[i];
            gcPI.paymentTransaction.setTransactionID(order.orderNo);
            GiftCertificateMgr.redeemGiftCertificate(gcPI);
        }
    }
};

exports.redeemGiftCertificate.public = true;
