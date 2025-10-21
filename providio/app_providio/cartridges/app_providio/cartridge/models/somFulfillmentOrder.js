'use strict';

/**
 * Create a SOM fulfillment order model
 * @constructor
 * @classdesc class that represents a Fulfillment Order object
 *
 * @param  {Object} fulfillmentDetails - details to create somFulfillmentOrder model
 * @property {string} fulfillmentDetails.Id - fulfillmentOrder ID or null if the details is not from a fulfillment
 * @property {string} fulfillmentDetails.orderSummaryId - orderSummary ID
 * @property {string} fulfillmentDetails.fulfillmentStatus - the status of the fulfillmentOrder: Ordered, Inprogress, or Shipped
 * @property {Array} fulfillmentDetails.orderLineItems - an Array of order items for the fulfillment
 */
function SomFulfillmentOrder(fulfillmentDetails) {
    var somPreferences = require('*/cartridge/config/somPreferences');
    var STATUSORDERED = somPreferences.statusOrdered;
    var STATUSINPROGRESS = somPreferences.statusInProgress;
    var STATUSSHIPPED = somPreferences.statusShipped;
    var STATUSCANCELED = somPreferences.statusCanceled;
    var STATUSRETURNINITIATED = somPreferences.statusReturnInitiated;
    var STATUSRETURNED = somPreferences.statusReturned;

    this.id = null;
    this.orderSummaryId = null;
    this.status = '-';
    this.statusDisplayLabel = '';
    this.orderItems = null;
    this.a11yViewOrderDetailsText = '';
    this.trackingNumber = null;
    this.trackingURL = null;
    this.trackingType = null;

    if (fulfillmentDetails) {
        var OrderItems = require('*/cartridge/models/somOrderItems');
        var Resource = require('dw/web/Resource');
        this.id = fulfillmentDetails.id ? fulfillmentDetails.id : '';
        this.orderSummaryId = fulfillmentDetails.orderSummaryId;
        this.status = fulfillmentDetails.fulfillmentStatus;
        this.orderItems = new OrderItems(fulfillmentDetails.orderLineItems);
        this.trackingNumber = fulfillmentDetails.trackingNumber;
        this.trackingType = fulfillmentDetails.trackingType;
        this.fulfilledToAddress = fulfillmentDetails.fulfilledToAddress;

        if (fulfillmentDetails.somApiOrderAccount) {
            this.fulfilledToAddress.firstName = fulfillmentDetails.somApiOrderAccount.FirstName;
            this.fulfilledToAddress.lastName = fulfillmentDetails.somApiOrderAccount.LastName;
        }
        if (this.status === STATUSORDERED) {
            this.statusDisplayLabel = Resource.msg('label.orderhistory.status.ordered', 'account', null);
            this.a11yViewOrderDetailsText = Resource.msgf('label.vieworderdetail.status.ordered', 'account', null, fulfillmentDetails.sfccOrderNumber);
        } else if (this.status === STATUSINPROGRESS) {
            this.statusDisplayLabel = Resource.msg('label.orderhistory.status.inprogress', 'account', null);
            this.a11yViewOrderDetailsText = Resource.msgf('label.vieworderdetail.status.inprogress', 'account', null, fulfillmentDetails.sfccOrderNumber);
        } else if (this.status === STATUSSHIPPED) {
            this.statusDisplayLabel = Resource.msg('label.orderhistory.status.shipped', 'account', null);
            this.a11yViewOrderDetailsText = Resource.msgf('label.vieworderdetail.status.shipped', 'account', null, fulfillmentDetails.sfccOrderNumber);
        } else if (this.status === STATUSCANCELED) {
            this.statusDisplayLabel = Resource.msg('label.orderhistory.status.canceled', 'account', null);
            this.a11yViewOrderDetailsText = Resource.msgf('label.vieworderdetail.status.canceled', 'account', null, fulfillmentDetails.sfccOrderNumber);
        } else if (this.status === STATUSRETURNINITIATED) {
            this.statusDisplayLabel = Resource.msg('label.orderhistory.status.returninitiated', 'account', null);
            this.a11yViewOrderDetailsText = Resource.msgf('label.vieworderdetail.status.returninitiated', 'account', null, fulfillmentDetails.sfccOrderNumber);
        } else if (this.status === STATUSRETURNED) {
            this.statusDisplayLabel = Resource.msg('label.orderhistory.status.returned', 'account', null);
            this.a11yViewOrderDetailsText = Resource.msgf('label.vieworderdetail.status.returned', 'account', null, fulfillmentDetails.sfccOrderNumber);
        }
        var shipments = fulfillmentDetails && fulfillmentDetails.shipments;
        if (shipments) {
            for (var i = 0, len = shipments.length; i < len; i++) {
                let shipment = shipments[i];

                if (shipment.trackingNumber) {
                    var trackingNumber = shipment.trackingNumber;
                    var usps_pattern = /^(94|93|92|94|95)[0-9]{20}$|^(94|93|92|94|95)[0-9]{22}$|^(70|14|23|03)[0-9]{14}$|^(M0|82)[0-9]{8}$|^([A-Z]{2})[0-9]{9}([A-Z]{2})$/;
                    var ups_pattern = /^(1Z)[0-9A-Z]{16}$|^(T)+[0-9A-Z]{10}$|^[0-9]{9}$|^[0-9]{26}$/;
                    var fedex_pattern = /^[0-9]{20}$|^[0-9]{15}$|^[0-9]{12}$|^[0-9]{22}$/;
        
                    if (fedex_pattern.test(trackingNumber)) {
                        shipment.trackingURL = 'https://www.fedex.com/apps/fedextrack/?action=track&trackingnumber=' + trackingNumber;
                    } else if (usps_pattern.test(trackingNumber)) {
                        shipment.trackingURL = 'https://tools.usps.com/go/TrackConfirmAction_input?strOrigTrackNum=' + trackingNumber;
                    } else if (ups_pattern.test(trackingNumber)) {
                        shipment.trackingURL = 'https://www.ups.com/mobile/track?trackingNumber=' + trackingNumber;
                    }
                }
            }
        }
        this.shipments = shipments;
    }
}

module.exports = SomFulfillmentOrder;
