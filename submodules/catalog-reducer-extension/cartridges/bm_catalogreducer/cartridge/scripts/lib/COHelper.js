'use strict';

const CustomObjectMgr = require('dw/object/CustomObjectMgr');
const Logger = require('dw/system/Logger');
const Transaction = require('dw/system/Transaction');

const CUSTOM_OBJECT_TYPE = 'CatalogReducerDefinition';
const CUSTOM_OBJECT_ID = 'CatalogReducerInfoFromUI';

const CurrentLocale = request.getLocale();
var localesLength, count = 0, locale = 'x-default';

// Function will preapare the category assignment.
function writeCatagoryAssignemt(xmlWriter, primaryCatAssignment) {
    if(primaryCatAssignment){
        xmlWriter.writeStartElement('category-assignment');
        xmlWriter.writeAttribute('category-id', primaryCatAssignment.category.ID);
        xmlWriter.writeAttribute('product-id', primaryCatAssignment.product.ID);
            xmlWriter.writeStartElement('primary-flag');
            xmlWriter.writeCharacters(primaryCatAssignment ? true : false);
            xmlWriter.writeEndElement(); //</primary-flag>
        xmlWriter.writeEndElement(); //</category-assignment>
    }
}

function getPrimaryCategoryAssignment(product) {
    return product.primaryCategoryAssignment;
}

// Function will prepare the variation attributes.
function writeVariationAttribute(xmlWriter, variationModel, params) {
    for(var i = 0; i < variationModel.productVariationAttributes.length; i++){
        var variantionAttribute = variationModel.productVariationAttributes[i];
        xmlWriter.writeStartElement('variation-attribute');
        xmlWriter.writeAttribute('attribute-id', variantionAttribute.attributeID);
        xmlWriter.writeAttribute('variation-attribute-id', variantionAttribute.attributeID);
        do {
            if (variantionAttribute.displayName) {
                xmlWriter.writeStartElement('display-name');
                xmlWriter.writeAttribute('xml:lang', locale);
                xmlWriter.writeCharacters(variantionAttribute.displayName);
                xmlWriter.writeEndElement(); //</display-name>
            }

            if(localesLength){
                setLocale(params.Locales[count]);
                count++;
                locale = request.getLocale().replace("_", "-");
            }
        } while (localesLength && count < localesLength);
        resetLocaleAndCount();
            xmlWriter.writeStartElement('variation-attribute-values');
                //Loop the attribute values
                // Loop STARTS
                var variationAttributeValues = variationModel.getAllValues(variantionAttribute);
                if(variationAttributeValues){
                    var collections = require('*/cartridge/scripts/util/collections');
                    collections.forEach(variationAttributeValues, function(variantAttrValue){
                        xmlWriter.writeStartElement('variation-attribute-value');
                        xmlWriter.writeAttribute('value', variantAttrValue.value);
                        do {
                            if (variantAttrValue.displayValue) {
                                xmlWriter.writeStartElement('display-value');
                                xmlWriter.writeAttribute('xml:lang', locale);
                                xmlWriter.writeCharacters(variantAttrValue.displayValue);
                                xmlWriter.writeEndElement(); //</display-value>
                            }

                            if(localesLength){
                                setLocale(params.Locales[count]);
                                count++;
                                locale = request.getLocale().replace("_", "-");
                            }
                        } while (localesLength && count < localesLength);
                        resetLocaleAndCount();
                        xmlWriter.writeEndElement(); //</variation-attribute-value>
                    });
                }
                // ENDS
            xmlWriter.writeEndElement(); //</variation-attribute-values>
        xmlWriter.writeEndElement(); //</variation-attribute>
    }
}

// This function will prepare the custom properties of a product.
function writeCustomAttributes(xmlWriter, customProps) {
    var customPropsKeys = Object.keys(customProps);
    if(customPropsKeys.length){
        xmlWriter.writeStartElement('custom-attributes');
        for (var key of customPropsKeys) {
            xmlWriter.writeStartElement('custom-attribute');
            xmlWriter.writeAttribute('attribute-id', key);
            xmlWriter.writeCharacters(customProps[key]);
            xmlWriter.writeEndElement(); //</custom-attribute>
        }
        xmlWriter.writeEndElement(); //</custom-attributes>
    }
}

function getImagePath(image, viewType) {
    var path = image.url.toString().split(viewType);
    return (viewType + path[path.length - 1]);
}

// This function prepares the Images.
function writeProductImages(xmlWriter, product, catReducerObj) {
    var imageViewTypes = !empty(catReducerObj.imageSizes) && catReducerObj.imageSizes.split(',');
    if(imageViewTypes && imageViewTypes.length){
        xmlWriter.writeStartElement('images');
            for (var viewType of imageViewTypes) {
                xmlWriter.writeStartElement('image-group');
                xmlWriter.writeAttribute('view-type', viewType);
                var imageList = product.getImages(viewType);
                for (var i = 0; i < imageList.length; i++) {
                    xmlWriter.writeStartElement('image');
                    xmlWriter.writeAttribute('path', getImagePath(imageList[i], viewType));
                    xmlWriter.writeEndElement(); //</image>
                }
                xmlWriter.writeEndElement(); //</image-group>

                var variationModel = product.variationModel;
                //hard coded.
                var productVariationAttribute = !empty(variationModel.productVariationAttributes) && variationModel.productVariationAttributes[0];
                if (productVariationAttribute) {
                    var variantionAttrValue = variationModel.getFilteredValues(productVariationAttribute)[0];

                    xmlWriter.writeStartElement('image-group');
                    xmlWriter.writeAttribute('view-type', viewType);

                    xmlWriter.writeStartElement('variation');
                    xmlWriter.writeAttribute('attribute-id', productVariationAttribute.ID);
                    xmlWriter.writeAttribute('value', variantionAttrValue.value);
                    xmlWriter.writeEndElement(); //</variation>

                    var variantImageList = variationModel.getImages(viewType);
                    for (var j = 0; j < variantImageList.length; j++) {
                        xmlWriter.writeStartElement('image');
                        xmlWriter.writeAttribute('path', getImagePath(variantImageList[j], viewType));
                        xmlWriter.writeEndElement(); //</image>
                    }
                    xmlWriter.writeEndElement(); //</image-group>
                }
            }
        xmlWriter.writeEndElement(); //</images>
    }
}

// Function sets the locale.
function setLocale(locale) {
    request.setLocale(locale)
}

// Funtion that resets the local and count.
function resetLocaleAndCount() {
    request.setLocale(CurrentLocale);
    count = 0;
    locale = 'x-default';
}

// This function prepare the xml of all specific products xml.
function writeSpecificProducts(xmlWriter, product, params) {
    localesLength = params.Locales && params.Locales.length;

        xmlWriter.writeStartElement('product');
        xmlWriter.writeAttribute('product-id', product.ID);

            xmlWriter.writeStartElement('min-order-quantity');
            xmlWriter.writeCharacters(product.minOrderQuantity.value);
            xmlWriter.writeEndElement(); //</min-order-quantity>

            xmlWriter.writeStartElement('step-quantity');
            xmlWriter.writeCharacters(product.stepQuantity.value);
            xmlWriter.writeEndElement(); //</step-quantity>

            do {
                if (product.name) {
                    xmlWriter.writeStartElement('display-name');
                    xmlWriter.writeAttribute('xml:lang', locale);
                    xmlWriter.writeCharacters(product.name);
                    xmlWriter.writeEndElement(); // </display-name>
                }

                if(localesLength){
                    setLocale(params.Locales[count]);
                    count++;
                    locale = request.getLocale().replace("_", "-");
                }
            } while (localesLength && count < localesLength);
            resetLocaleAndCount();

            do {
                if (product.shortDescription) {
                    xmlWriter.writeStartElement('short-description');
                    xmlWriter.writeAttribute('xml:lang', locale);
                    xmlWriter.writeCharacters(product.shortDescription);
                    xmlWriter.writeEndElement(); //</short-description>
                }

                if(localesLength){
                    setLocale(params.Locales[count]);
                    count++;
                    locale = request.getLocale().replace("_", "-");
                }
            } while (localesLength && count < localesLength);
            resetLocaleAndCount();

            do {
                if (product.longDescription) {
                    xmlWriter.writeStartElement('long-description');
                    xmlWriter.writeAttribute('xml:lang', locale);
                    xmlWriter.writeCharacters(product.longDescription);
                    xmlWriter.writeEndElement(); //</long-description>
                }

                if(localesLength){
                    setLocale(params.Locales[count]);
                    count++;
                    locale = request.getLocale().replace("_", "-");
                }
            } while (localesLength && count < localesLength);
            resetLocaleAndCount();

            // xmlWriter.writeStartElement('store-force-price-flag');
            // xmlWriter.writeCharacters('');
            // xmlWriter.writeEndElement(); //</store-force-price-flag>

            // xmlWriter.writeStartElement('store-non-inventory-flag');
            // xmlWriter.writeCharacters('');
            // xmlWriter.writeEndElement(); //</store-non-inventory-flag>

            // xmlWriter.writeStartElement('store-non-revenue-flag');
            // xmlWriter.writeCharacters('');
            // xmlWriter.writeEndElement(); //</store-non-revenue-flag>

            // xmlWriter.writeStartElement('store-non-discountable-flag');
            // xmlWriter.writeCharacters('');
            // xmlWriter.writeEndElement(); //</store-non-discountable-flag>

            xmlWriter.writeStartElement('online-flag');
            xmlWriter.writeCharacters(product.online);
            xmlWriter.writeEndElement(); //</online-flag>

            if(product.onlineFrom){
                xmlWriter.writeStartElement('online-from');
                xmlWriter.writeCharacters(product.onlineFrom.toISOString());
                xmlWriter.writeEndElement(); //</online-from>
            }

            xmlWriter.writeStartElement('available-flag');
            xmlWriter.writeCharacters(product.availableFlag);
            xmlWriter.writeEndElement(); //</available-flag>

            xmlWriter.writeStartElement('searchable-flag');
            xmlWriter.writeCharacters(product.searchableFlag);
            xmlWriter.writeEndElement(); //</searchable-flag>

            var catReducerObj = params.CatalogReducerObj;
            if(catReducerObj && catReducerObj.exportImages){
                writeProductImages(xmlWriter, product, catReducerObj);
            }

            if(product.taxClassID){
                xmlWriter.writeStartElement('tax-class-id');
                xmlWriter.writeCharacters(product.taxClassID);
                xmlWriter.writeEndElement(); //</>
            }

            if(product.siteMapIncluded){
                xmlWriter.writeStartElement('sitemap-included-flag');
                xmlWriter.writeCharacters(product.siteMapIncluded);
                xmlWriter.writeEndElement(); //</sitemap-included-flag>
            }

            if(product.siteMapChangeFrequency){
                xmlWriter.writeStartElement('sitemap-changefrequency');
                xmlWriter.writeCharacters(product.siteMapChangeFrequency);
                xmlWriter.writeEndElement(); //</sitemap-changefrequency>
            }

            if(product.siteMapPriority){
                xmlWriter.writeStartElement('sitemap-priority');
                xmlWriter.writeCharacters(product.siteMapPriority);
                xmlWriter.writeEndElement(); //</sitemap-priority>
            }

            xmlWriter.writeStartElement('page-attributes');
            do {
                if(product.name){
                    xmlWriter.writeStartElement('page-title');
                    xmlWriter.writeAttribute('xml:lang', locale);
                    xmlWriter.writeCharacters(product.name);
                    xmlWriter.writeEndElement(); //</page-title>
                }

                if(localesLength){
                    setLocale(params.Locales[count]);
                    count++;
                    locale = request.getLocale().replace("_", "-");
                }
            } while (localesLength && count < localesLength);
            resetLocaleAndCount();

            do {
                if(product.shortDescription){
                    xmlWriter.writeStartElement('page-description');
                    xmlWriter.writeAttribute('xml:lang', locale);
                    xmlWriter.writeCharacters(product.shortDescription);
                    xmlWriter.writeEndElement(); //</page-description>
                }

                if(localesLength){
                    setLocale(params.Locales[count]);
                    count++;
                    locale = request.getLocale().replace("_", "-");
                }
            } while (localesLength && count < localesLength);
            resetLocaleAndCount();

            do {
                if(product.name){
                    xmlWriter.writeStartElement('page-url');
                    xmlWriter.writeAttribute('xml:lang', locale);
                    xmlWriter.writeCharacters(product.name);
                    xmlWriter.writeEndElement(); //</page-url>
                }

                if(localesLength){
                    setLocale(params.Locales[count]);
                    count++;
                    locale = request.getLocale().replace("_", "-");
                }
            } while (localesLength && count < localesLength);
            resetLocaleAndCount();

            xmlWriter.writeEndElement(); //</page-attributes>

            if(Object.keys(product.custom).length){
                writeCustomAttributes(xmlWriter, product.custom);
            }

            // Product Set
            if(product.productSet){
                xmlWriter.writeStartElement('product-set-products');
                var collections = require('*/cartridge/scripts/util/collections');
                    collections.forEach(product.productSetProducts, function(prod){
                        if(prod.productSetProduct){
                            xmlWriter.writeStartElement('product-set-product');
                            xmlWriter.writeAttribute('product-id', prod.ID);
                            xmlWriter.writeEndElement(); //</product-id>
                        }
                    });
                xmlWriter.writeEndElement(); //</product-set-products>
            } else if(product.bundle){ // product bundel
                xmlWriter.writeStartElement('bundled-products');
                var collections = require('*/cartridge/scripts/util/collections');
                collections.forEach(product.bundledProducts, function(bundledProd){
                    if(bundledProd.bundled){
                        xmlWriter.writeStartElement('bundled-product');
                        xmlWriter.writeAttribute('product-id', bundledProd.ID);
                            xmlWriter.writeStartElement('quantity');
                            xmlWriter.writeCharacters(1);
                            xmlWriter.writeEndElement(); //</quantity>
                        xmlWriter.writeEndElement(); //</bundled-product>
                    }
                })
                xmlWriter.writeEndElement(); //</bundled-products>
            }

            // Product Variations
            // STARTS
            if(!product.productSet || !product.bundle){
                xmlWriter.writeStartElement('variations');
                    xmlWriter.writeStartElement('attributes');
                    writeVariationAttribute(xmlWriter, product.variationModel, params);
                    xmlWriter.writeEndElement(); //</attributes>

                    xmlWriter.writeStartElement('variants');
                        // Loop the variants
                        var collections = require('*/cartridge/scripts/util/collections');
                        collections.forEach(product.variants, function(variant){
                            xmlWriter.writeStartElement('variant');
                            xmlWriter.writeAttribute('product-id', variant.ID);
                            xmlWriter.writeEndElement(); //</variant>
                        });
                    xmlWriter.writeEndElement(); //</variants>
                xmlWriter.writeEndElement(); //</variations>
            }
        // Ends Product Variantions.

            xmlWriter.writeStartElement('classification-category');
            xmlWriter.writeCharacters((product.classificationCategory && product.classificationCategory.ID) || '');
            xmlWriter.writeEndElement(); //</classification-category>

            xmlWriter.writeStartElement('pinterest-enabled-flag');
            xmlWriter.writeCharacters(product.pinterestEnabled);
            xmlWriter.writeEndElement(); //</pinterest-enabled-flag>

            xmlWriter.writeStartElement('facebook-enabled-flag');
            xmlWriter.writeCharacters(product.facebookEnabled);
            xmlWriter.writeEndElement(); //</facebook-enabled-flag>

            /**
             *xmlWriter.writeStartElement('store-attributes');
                xmlWriter.writeStartElement('force-price-flag');
                xmlWriter.writeCharacters('');
                xmlWriter.writeEndElement(); //</force-price-flag>
                xmlWriter.writeStartElement('non-inventory-flag');
                xmlWriter.writeCharacters('');
                xmlWriter.writeEndElement(); //</non-inventory-flag>
                xmlWriter.writeStartElement('non-revenue-flag');
                xmlWriter.writeCharacters('');
                xmlWriter.writeEndElement(); //</non-revenue-flag>
                xmlWriter.writeStartElement('non-discountable-flag');
                xmlWriter.writeCharacters('');
                xmlWriter.writeEndElement(); //</non-discountable-flag>
              xmlWriter.writeEndElement(); //</store-attributes>
             */

        xmlWriter.writeEndElement(); //</product>
}

module.exports = {
    /**
     * Create a new custom object based on given details
     *
     * @param {Object} details
     */
    createCustomObject: function createCustomObject(details) {
        Transaction.wrap(function() {
            var prevCOs = CustomObjectMgr.getAllCustomObjects(CUSTOM_OBJECT_TYPE);
            while (prevCOs.hasNext()) {
                CustomObjectMgr.remove(prevCOs.next());
            }
            prevCOs.close();

            var co = CustomObjectMgr.createCustomObject(CUSTOM_OBJECT_TYPE, CUSTOM_OBJECT_ID);

            co.custom.numberProducts = details.NumberOfProducts;
            co.custom.onlineProducts = details.OnlineProducts;
            co.custom.exportImages = details.ExportImages;
            co.custom.zipAndMoveToInstance = details.ZipAndMove;
            co.custom.productIDs = details.ProductIDs;
            co.custom.imageSizes = details.ImageSizes;
            co.custom.masterCatalogs = details.MasterCatalog;
            co.custom.storefrontCatalog = details.StorefrontCatalog;
            co.custom.running = true; // mark CO as running
            co.custom.progress = 10; // mark export at 10 percent progression
        });
    },

    /**
     * Returns the first found custom object record.
     * As we should always have only one custom object at a time, it should always be the one we need for the export
     *
     * @returns {dw/object/CustomObject}
     */
    getCustomObject: function getCustomObject() {
        try {
            return CustomObjectMgr.getCustomObject(CUSTOM_OBJECT_TYPE, CUSTOM_OBJECT_ID);
        } catch (e) {
            Logger.error('Cannot fetch custom objects. Error:', e);
        }
    },

    /**
     * Set the progress value to the given custom object
     * In case the co has been created from the UI, it will show up in the Business Manager
     * Else, it can be used as debug values to understand when the job fails (if it fails)
     *
     * @param {dw/object/CustomObject} co
     * @param {Number} progressValue
     */
    setProgress: function setProgress(co, progressValue) {
        if (empty(co)) {
            return;
        }

        Transaction.wrap(function() {
            co.custom.progress = progressValue;
        });
    },

    /**
     * Set the running state to the given custom object
     * In case the co has been created from the UI, it will show up in the Business Manager
     * Else, it can be used as debug values to understand when the job fails (if it fails)
     *
     * @param {dw/object/CustomObject} co
     * @param {Boolean} runningState
     */
    setRunningState: function setProgress(co, runningState) {
        if (empty(co)) {
            return;
        }

        Transaction.wrap(function() {
            co.custom.running = runningState;
        });
    },

    /**
     * Get the progress slice for a catalog export
     * This is calculated based on the current progress state and the steps to be done after exports
     *
     * @param {dw/object/CustomObject} co
     * @param {Array} arrayofCatalogIDs
     *
     * @returns {Number}
     */
    getProgressCatalogSlice: function getProgressCatalogSlice(co, arrayofCatalogIDs) {
        if (empty(co) || empty(arrayofCatalogIDs)) {
            return 0;
        }

        // The remaining progress for catalogs is the total minus the current progress state
        var progressTotalForCatalogs = 100 - co.custom.progress;

        progressTotalForCatalogs -= [
            // If the export image step is required, the remaining progress for catalogs decrease
            co.custom.exportImages,
            // If the zip and move step is required, the remaining progress for catalogs decrease
            co.custom.zipAndMoveToInstance
        ].filter(function (val) {
            return val === true;
        }).length * 10;

        return progressTotalForCatalogs / arrayofCatalogIDs.length;
    },

    /**
     * Remove the given custom object in case that custom object has been created by the UI
     *
     * @param {dw/object/CustomObject} co
     */
    removeCustomObject: function removeCustomObject(co) {
        if (empty(co)) {
            return;
        }

        Transaction.wrap(function() {
            CustomObjectMgr.remove(co);
        });
    },

    exportCatalog: function (params) {
        var Status = require('dw/system/Status');
        var File = require('dw/io/File');
        var FileWriter = require('dw/io/FileWriter');
        var XMLStreamWriter = require('dw/io/XMLStreamWriter');

        var result ={};
        try {

            // create Directory "IMPEX/src/catalog/" if not exists in impex location
            var completeFolderPath = File.IMPEX + '/src/catalog/';
            var brDir = new File(completeFolderPath);
            if (!brDir.exists()) {
                brDir.mkdirs();
            }
            var file, fileWriter, xmlWriter;
            file = new File(completeFolderPath + '/catalogReducer_'+ params.CatalogID +'.xml');
            fileWriter = new FileWriter(file, 'UTF-8');
            xmlWriter = new XMLStreamWriter(fileWriter);

            // <?xml version="1.0" encoding="UTF-8"?>
            xmlWriter.writeStartDocument('UTF-8', '1.0');
            xmlWriter.writeStartElement('catalog');
            xmlWriter.writeAttribute('xmlns', 'http://www.demandware.com/xml/impex/catalog/2006-10-31');
            xmlWriter.writeAttribute('catalog-id', params.CatalogID);

            xmlWriter.writeStartElement('header');
                xmlWriter.writeStartElement('image-settings');

                    xmlWriter.writeStartElement('internal-location');
                    xmlWriter.writeAttribute('base-path', '/images/');
                    xmlWriter.writeEndElement(); //</internal-location>

                    xmlWriter.writeStartElement('view-types');
                    var catReducerObj = params.CatalogReducerObj;
                    if (catReducerObj && catReducerObj.exportImages) {
                        var imageViewTypes = !empty(catReducerObj.imageSizes) && catReducerObj.imageSizes.split(',');
                        if (imageViewTypes && imageViewTypes.length) {
                            for (var viewType of imageViewTypes) {
                                xmlWriter.writeStartElement('view-type');
                                xmlWriter.writeCharacters(viewType);
                                xmlWriter.writeEndElement(); //</view-type>
                            }
                        }
                    }
                    xmlWriter.writeEndElement(); //</view-types>

                    xmlWriter.writeStartElement('variation-attribute-id');
                    xmlWriter.writeCharacters('color');
                    xmlWriter.writeEndElement(); //</variation-attribute-id>

                    xmlWriter.writeStartElement('alt-pattern');
                    xmlWriter.writeCharacters('${productname}, ${variationvalue}, ${viewtype}');
                    xmlWriter.writeEndElement(); //</alt-pattern>

                    xmlWriter.writeStartElement('title-pattern');
                    xmlWriter.writeCharacters('${productname}, ${variationvalue}');
                    xmlWriter.writeEndElement(); //</title-pattern>

                xmlWriter.writeEndElement(); //</image-settings>
            xmlWriter.writeEndElement(); //</header>

            var product, specificProductsIterator = params.Products;
            var catagoryAssignmentArray = [];
            while (specificProductsIterator.hasNext()) {
                product = specificProductsIterator.next();
                writeSpecificProducts(xmlWriter, product, params);
                catagoryAssignmentArray.push(getPrimaryCategoryAssignment(product));
            }

            for(var index in catagoryAssignmentArray){
                writeCatagoryAssignemt(xmlWriter, catagoryAssignmentArray[index]);
            }

            xmlWriter.writeEndElement(); // </catalog>
            xmlWriter.writeEndDocument();

            // release all open resources
            xmlWriter.flush();
            xmlWriter.close();
            fileWriter.flush();
            fileWriter.close();

            result.Status = new Status(Status.OK);
        } catch (error) {
            result.Status = new Status(Status.ERROR, 'Error occured while preparing the catalogReducer xml file');
        }

        return result;
    }
};
