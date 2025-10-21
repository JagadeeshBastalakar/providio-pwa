/** Script provides Order history information in XML format;
 */

'use strict';
var OrderMgr = require('dw/order/OrderMgr');
var finalXML = new XML();
var PagingModel = require('dw/web/PagingModel');
var ArrayList = require('dw/util/ArrayList');
var Order = require('dw/order/Order');


/**
	@param {Date/String} startDate - starting date for filtering orders or empty string in case filters not applied 
	@param {Date/String} endDate - closing date for filtering orders or empty string in case filters not applied 
	@param {Number} page - number of page where start will be set in PagingModel
	@param {boolean} sfra - marker wether script was launched from sfra controller
 	Collects Orders within defined range and brings and returns them in XML format
 	@returns {XML};
 */

function extract(startDate, endDate, page, sfra){
	var iterator = OrderMgr.searchOrders('lastModified > {0} AND lastModified < {1} AND status != {2} AND status != {3} AND status != {4}', 'lastModified desc', startDate, endDate, Order.ORDER_STATUS_COMPLETED, Order.SHIPPING_STATUS_SHIPPED, Order.ORDER_STATUS_CANCELLED);
	var filteredOrders = new ArrayList();
		
	while (iterator.hasNext()){
		let order = iterator.next();
		//  orders are pushed only if they have address to exclude orders with gift certificate and multishipping
		if( order.getShipments()[0].shippingAddress.address1 &&  order.getShipments().length == 1  ){
			filteredOrders.push(order);
		}
	}
	iterator.close();
	
	var pages = new PagingModel(filteredOrders.iterator(), filteredOrders.length),
        pageOrders = [];
	
	if (pages.empty){
		finalXML = <Orders pages="1"></Orders>;
		return finalXML;
	}
	var pageSize = 10;
	
	var pageIndex = page ? page - 1 : 0;
	
    pages.setPageSize(pageSize);
    pages.setStart(pageIndex * pageSize);
    
	var pagesNumber = pages.getPageCount();
	finalXML = <Orders pages={pagesNumber}></Orders>;
	
	
    while ( pages.pageElements.hasNext() ) {
        let order = pages.pageElements.next();
        finalXML.appendChild(XMLprepare(order, sfra));
    }
	
	return finalXML;
}

/**
	@param {dw.order.Order} order - order to be converted to XML;
	@param {boolean} sfra - marker wether script was launched from sfra controller
	Prepares XML data for a single order
	@returns {XML};
 */

function XMLprepare(order, sfra){
	var StringUtils = require('dw/util/StringUtils');
	var Calendar = require('dw/util/Calendar');
	var orderXML = new XML();
	var notes = !empty(order.getNotes()) ? order.getNotes()[0].text : "";
	var shipment = order.getShipments()[0];
	var paymentInstrument = order.getPaymentInstruments()[0];
	orderXML = <Order>
    <OrderID>{order.UUID}</OrderID>
    <OrderNumber>{order.orderNo}</OrderNumber>
    <OrderDate>{StringUtils.formatCalendar(new Calendar(new Date(order.creationDate)), "MM/dd/yyyy HH:mm")}</OrderDate>
    <OrderStatus>{order.status.getDisplayValue()}</OrderStatus>
    <LastModified>{StringUtils.formatCalendar(new Calendar(new Date(order.lastModified)), "MM/dd/yyyy HH:mm")}</LastModified>
    <ShippingMethod>{shipment.shippingMethod.displayName}</ShippingMethod>
    <PaymentMethod>{paymentInstrument.paymentMethod}</PaymentMethod>
    <OrderTotal>{order.getTotalGrossPrice().getValue()}</OrderTotal>
    <TaxAmount>{order.getTotalTax()}</TaxAmount>
    <ShippingAmount>{order.adjustedShippingTotalNetPrice}</ShippingAmount>
    <CustomerNotes>{notes}</CustomerNotes>
    <InternalNotes></InternalNotes>
    <Gift>{shipment.isGift()}</Gift>
    <GiftMessage>{shipment.getGiftMessage() ? shipment.getGiftMessage() : ""}</GiftMessage>
    <CustomField1></CustomField1>
    <CustomField2></CustomField2>
    <CustomField3></CustomField3>
  </Order>;
  
  var customerXML = new XML();  
  customerXML = fillCustomer(order, sfra);  
  orderXML.appendChild(customerXML);
  orderXML.appendChild(fillProducts(order));
  
  return orderXML;
}

/**
	@param {dw.order.Order} order - order to be converted to XML;
	@param {boolean} sfra - marker wether script was launched from sfra controller
	Includes Customer XML data and launches Shipments & Billing information convertation;
 	@returns {XML};
 */

function fillCustomer(order, sfra){
	var renderXML = new XML();
	renderXML = <Customer>
					<CustomerCode>{order.customerEmail}</CustomerCode>
				</Customer>;
	var shipment = order.getShipments()[0];
    renderXML.appendChild(fillShipments(shipment, sfra));
	renderXML.appendChild(fillBilling(order));
	return renderXML;
}

/**
	@param {dw.order.Shipment} shipment - shipment to be converted to XML;
	@param {boolean} sfra - marker wether script was launched from sfra controller
	Includes Shipment data in XML ;
 	@returns {XML};
 */

function fillShipments(shipment, sfra){
	var renderXML = new XML();
	var address = shipment.shippingAddress;
	renderXML = <ShipTo>
		<Name>{address.fullName}</Name>
        <Company>{address.companyName ? address.companyName : ""}</Company>
        <Address1>{address.address1}</Address1>
        <Address2>{address.address2 ? address.address2 : ""}</Address2>
        <City>{address.city}</City>
        <State>{address.stateCode}</State>
        <PostalCode>{address.postalCode}</PostalCode>
        <Country>{!sfra ? address.countryCode.getDisplayValue().toUpperCase() : address.countryCode.value.toUpperCase()}</Country>
        <Phone>{address.phone}</Phone>
        </ShipTo>;
	return renderXML;
}


/**
	@param {dw.order.Order} order - order to be converted to XML;
	Includes Billing data in XML;
 	@returns {XML};
 */

function fillBilling(order){
	var renderXML = new XML();
	var billingAddress = order.getBillingAddress();
	renderXML = <BillTo>
        <Name>{billingAddress.fullName}</Name>
        <Company>{billingAddress.companyName ? billingAddress.companyName : ""}</Company>
        <Phone>{billingAddress.phone}</Phone>
        <Email>{order.customerEmail}</Email>
      </BillTo>;
	return renderXML;
}

/**
	@param {dw.order.Order} order - order to be converted to XML;
	Includes Products data in XML;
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
	Includes Products data in XML;
 	@returns {XML};
 */

function fillItem(item){
	var renderXML = new XML();
	
	var product = item.getProduct();
		if (product && !item.optionProductLineItem){
			var options = product.variationModel ? product.variationModel.productVariationAttributes : new ArrayList();		
	
			renderXML = <Item>
        		<SKU>{product.ID}</SKU>
        		<Name>{product.name}</Name>
        		<ImageUrl>{product.getImage('medium') ? product.getImage('medium').httpsURL.toString() : ""}</ImageUrl>
        		<Weight>0</Weight>
        		<WeightUnits>Pounds</WeightUnits>
        		<Quantity>{item.getQuantityValue()}</Quantity>
        		<UnitPrice>{item.netPrice.value}</UnitPrice>
        		<Location></Location>        
      		</Item>;
    		var optionsXML = new XML();
    		optionsXML = <Options></Options>;
    		var optionsIterator = options.iterator();
    		while(optionsIterator.hasNext()){
    			var option = optionsIterator.next();
    			var optionXML = new XML();
    			var selectedValue = product.variationModel.getSelectedValue(option);
    			optionXML = <Option>
           			<Name>{option.attributeID}</Name>
           			<Value>{selectedValue ? selectedValue.displayValue : ""}</Value>
           			<Weight>0</Weight>
        		</Option>;
        		optionsXML.appendChild(optionXML);
    		}
     
    		renderXML.appendChild(optionsXML);
			return renderXML;
		}
		if (item.optionProductLineItem){
			renderXML = <Item>
        		<SKU>{item.optionID}</SKU>
        		<Name>{item.productName}</Name>
        		<ImageUrl></ImageUrl>
        		<Weight>0</Weight>
        		<WeightUnits>Pounds</WeightUnits>
        		<Quantity>{item.getQuantityValue()}</Quantity>
        		<UnitPrice>{item.netPrice.value}</UnitPrice>
        		<Location></Location>        
      		</Item>;
			return renderXML;
		}
}

module.exports = {
	extract: extract
}