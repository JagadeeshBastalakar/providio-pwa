'use strict';

var Status = require('dw/system/Status');
var File = require('dw/io/File');
var FileWriter = require('dw/io/FileWriter');
var XMLStreamWriter = require('dw/io/XMLStreamWriter');

/**
 * return option values data
 * @param {dw.io.XMLStreamWriter} xmlWriter xmlWriter object
 */
function writeOptionValues(xmlWriter) {
    var i = 12;
    var price = 2.00;
    while (i < 200) {
        xmlWriter.writeStartElement('option-value');

        xmlWriter.writeAttribute('value-id', i);
        xmlWriter.writeAttribute('default', false);

        xmlWriter.writeStartElement('display-value');
        xmlWriter.writeAttribute('xml:lang', 'x-default');
        xmlWriter.writeCharacters(i);
        xmlWriter.writeEndElement(); // </display-value>

        xmlWriter.writeStartElement('option-value-prices');
        xmlWriter.writeStartElement('option-value-price');
        xmlWriter.writeAttribute('currency', 'USD');
        xmlWriter.writeCharacters(price * i);
        xmlWriter.writeEndElement(); // </option-value-price>
        xmlWriter.writeEndElement(); // </option-value-prices>

        xmlWriter.writeEndElement(); // </option-value>

        i += 2;
    }
}

/**
 * Executed Before Processing of Chunk
 */
exports.beforeStep = function () {
    // create Directory "IMPEX/src/seo/" if not exists in impex location
    var completeFolderPath = File.IMPEX + '/src/';
    var brDir = new File(completeFolderPath);
    if (!brDir.exists()) {
        brDir.mkdirs();
    }

    var file,
        fileWriter,
        xmlWriter;

    // create 'XMLStreamWriter' object which is used to write XML feeds.
    file = new File(completeFolderPath + '/productOptions.xml');
    fileWriter = new FileWriter(file, 'UTF-8');
    xmlWriter = new XMLStreamWriter(fileWriter);

    // <?xml version="1.0" encoding="UTF-8"?>
    xmlWriter.writeStartDocument('utf-8', '1.0');
    // <catalog xmlns="http://www.demandware.com/xml/impex/catalog/2006-10-31" catalog-id="master-catalog">
    xmlWriter.writeStartElement('catalog');
    xmlWriter.writeAttribute('xmlns', 'http://www.demandware.com/xml/impex/catalog/2006-10-31');
    xmlWriter.writeAttribute('catalog-id', 'apparel-m-catalog');
    xmlWriter.writeStartElement('product-option');
    xmlWriter.writeAttribute('option-id', 'length');
    xmlWriter.writeStartElement('display-name');
    xmlWriter.writeAttribute('xml:lang', 'x-default');
    xmlWriter.writeCharacters('Length');
    xmlWriter.writeEndElement(); // </display-name>
    xmlWriter.writeStartElement('sort-mode');
    xmlWriter.writeCharacters('price');
    xmlWriter.writeEndElement(); // </sort-mode>
    xmlWriter.writeStartElement('option-values');
    writeOptionValues(xmlWriter); // write all the option values
    xmlWriter.writeEndElement(); // </option-values>
    xmlWriter.writeEndElement(); // </product-option>
    xmlWriter.writeEndElement(); // </catalog>
    xmlWriter.writeEndDocument();

    // release all open resources
    xmlWriter.flush();
    xmlWriter.close();
    fileWriter.flush();
    fileWriter.close();
};

/**
 * Executed Before Processing of Chunk
 */
exports.getTotalCount = function () {

};

/**
 * Returns a single item to processed
 */
exports.read = function () {

};

/**
 * Process each item and returns required field in array
 */
exports.process = function () {

};

/**
 * Writes a single item to file
 */
exports.write = function () {

};

/**
 * Executes after processing of every chunk
 */
exports.afterChunk = function () {

};

/**
 * Executes after processing all the chunk and returns the status
 * @returns {Object} OK || ERROR
 */
exports.afterStep = function () {
    return new Status(Status.OK, 'OK', 'successfull');
};
