/** Script completes Order by provided Order Number and provides ShipNotice in XML format;
 */

var OrderMgr = require('dw/order/OrderMgr');
var Order = require('dw/order/Order');
var Transaction = require('dw/system/Transaction');

/**
	@param {dw.web.HttpParameter} orderNumber - Order identification number, provided as request parameter; 
	@param {dw.web.HttpParameter} carrier - ignored; 
	@param {dw.web.HttpParameter} service - ignored; 
	@param {dw.web.HttpParameter} trackingNumber - Shipment tracking number, provided as request parameter; 
 	Sets Order as Completed and creates XML with ShipNotice infromation.
 	@returns {XML};
 */

function update(orderNumber, carrier, service, trackingNumber){
	var resultXML = new XML();
	let xmlError = require('./xmlError');
	if (orderNumber.empty){
		resultXML = xmlError.create('Empty order number');
		return resultXML;
	}
	var currentOrder = OrderMgr.getOrder(orderNumber);
	var curOrd = OrderMgr.searchOrder('orderNo = {0}', orderNumber.stringValue);
	if (!currentOrder){
		resultXML = xmlError.create('Cannot find such order');
		return resultXML;
	}
	var shipment = currentOrder.getShipments()[0];
	var address = shipment.shippingAddress;
	var orderStatus = currentOrder.getStatus()
	
	if (currentOrder.getShippingStatus() == Order.SHIPPING_STATUS_SHIPPED || orderStatus == Order.ORDER_STATUS_COMPLETED){
		resultXML = xmlError.create('Order is already shipped');
		return resultXML;
	}
	Transaction.wrap(function(){
		
		var shipments = currentOrder.getShipments();
		var shipmentsIterator = shipments.iterator();
		var Shipment = require('dw/order/Shipment');
		while (shipmentsIterator.hasNext()){
			var currentShipment = shipmentsIterator.next();
			currentShipment.trackingNumber = trackingNumber;
			currentShipment.shippingStatus = Shipment.SHIPPING_STATUS_SHIPPED;
		}
		currentOrder.setShippingStatus(Order.SHIPPING_STATUS_SHIPPED);
		currentOrder.setStatus(Order.ORDER_STATUS_COMPLETED);
				
	});
	
	resultXML = prepareXML(currentOrder, trackingNumber);
	
	return resultXML;
}

/**
	@param {dw.web.Order} order - Order system object; 
	@param {dw.web.HttpParameter} trackingNumber - Shipment tracking number, provided as request parameter; 
 	Converts Order data to XML and launches Products & Customer information convertation;
 	@returns {XML};
 */

function prepareXML(order, trackingNumber){
	var renderXML = new XML();
	var StringUtils = require('dw/util/StringUtils');
	var Calendar = require('dw/util/Calendar');
	var currentCalendar = new Calendar(new Date());
	var shipment = order.getShipments()[0];
	
	var notes = !empty(order.getNotes()) ? order.getNotes()[0].text : "";
	
	renderXML = <ShipNotice>
		<OrderNumber>{order.orderNo}</OrderNumber>
		<OrderID>{order.UUID}</OrderID>
		<CustomerCode>{order.customerEmail}</CustomerCode>
		<CustomerNotes>{notes}</CustomerNotes>
		<InternalNotes></InternalNotes>
		<NotesToCustomer></NotesToCustomer>
		<NotifyCustomer></NotifyCustomer>
		<LabelCreateDate>{StringUtils.formatCalendar(currentCalendar, "MM/dd/yyyy HH:MM")}</LabelCreateDate>
		<ShipDate>{StringUtils.formatCalendar(currentCalendar, "MM/dd/yyyy")}</ShipDate>
		<Carrier>{shipment.shippingMethod.displayName}</Carrier>
		<Service>{shipment.shippingMethod.description}</Service>
		<TrackingNumber>{trackingNumber}</TrackingNumber>
		<ShippingCost>{order.adjustedShippingTotalNetPrice}</ShippingCost>
		<CustomField1></CustomField1>
		<CustomField2></CustomField2>
		<CustomField3></CustomField3>
		<Items>
			
		</Items>
	</ShipNotice>;
	
	renderXML.appendChild(fillProducts(order));
	renderXML.appendChild(fillCustomer(order));
	
	return renderXML;
}

/**
	@param {dw.web.Order} order - Order system object; 
 	Includes Customer data to XML;
 	@returns {XML};
 */

function fillCustomer(order){
	var renderXML = new XML();
	var shipment = order.getShipments()[0];
	var address = shipment.shippingAddress;
	renderXML = <Recipient>
		<Name>{address.fullName}</Name>
        <Company>{address.companyName}</Company>
        <Address1>{address.address1}</Address1>
        <Address2>{address.address2}</Address2>
        <City>{address.city}</City>
        <State>{address.stateCode}</State>
        <PostalCode>{address.postalCode}</PostalCode>
        <Country>{address.countryCode.getDisplayValue().toUpperCase()}</Country>
	</Recipient>;
	return renderXML;
}

/**
	@param {dw.web.Order} order - Order system object; 
 	Includes Products data to XML;
 	@returns {XML};
 */

function fillProducts(order){
	var renderXML = new XML();
	renderXML = <Items></Items>;
	var items = order.getAllProductLineItems();
	var iterator = items.iterator();
	while (iterator.hasNext()){
		var item = iterator.next();		
		renderXML.appendChild(fillItem(item));
	}
	
	return renderXML;
}

/**
	@param {dw.order.ProductLineItem} item - item to be converted to XML; 
 	Includes Item data to XML;
 	@returns {XML};
 */

function fillItem(item){
	var renderXML = new XML();
	var product = item.getProduct();
	if (product && !item.optionProductLineItem){
		renderXML = <Item>
			<SKU>{product.ID}</SKU>
			<Name>{product.name}</Name>
			<Quantity>{item.getQuantityValue()}</Quantity>
			<LineItemID>{product.ID}</LineItemID>
		</Item>;
		return renderXML;
	}
	if (item.optionProductLineItem){
		renderXML = <Item>
        	<SKU>{item.optionID}</SKU>
        	<Name>{item.productName}</Name>
        	<Quantity>{item.getQuantityValue()}</Quantity>
        	<LineItemID>{item.optionID}</LineItemID>        
      	</Item>;
		return renderXML;
	}
}

module.exports = {
	update: update
}