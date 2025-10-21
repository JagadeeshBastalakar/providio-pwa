'use strict';

var CatalogMgr = require('dw/catalog/CatalogMgr');
var Transaction = require('dw/system/Transaction');
var System = require('dw/system');
var FileWriter = require('dw/io/FileWriter');
var File = require('dw/io/File');
var IO = require('dw/io');
var XMLIndentingStreamWriter = require('dw/io/XMLIndentingStreamWriter');
var Logger = require('dw/system/Logger').getLogger('Scorchers', 'jobs.custom.ScorcherDeals');
var Status = require('dw/system/Status');
var STATUS_CODES = {
    OK: 'OK',
    ERROR: 'ERROR',
    WARN: 'WARN',
};

const PRICE_ASSIGNING_MODE = 'PRICE_ASSIGNING_MODE';
const PRICE_UNASSIGNING_MODE = 'PRICE_UNASSIGNING_MODE';
const CATEGORY_ASSIGNMENT_MODE = "CATEGORY_ASSIGNMENT_MODE"
const CATEGORY_UNASSIGNMENT_MODE = 'CATEGORY_UNASSIGNMENT_MODE';


var SCORCHERS_CATEGORY_ID = 'scorchers';
var SCORCHERS_DIR =  File.IMPEX + '/src/scorcher'


function readScorchersFromCategory() {
    var scorcherCategory = CatalogMgr.getCategory(SCORCHERS_CATEGORY_ID);
    if (!scorcherCategory) {
        throw new Status(Status.ERROR, STATUS_CODES.ERROR, 'Missing scorcher category [' + SCORCHERS_CATEGORY_ID + ']');
    }

    var scorchers = [];
    var iterator = scorcherCategory.products.iterator(); 
    while (iterator.hasNext()) {
        var scorcherProduct = iterator.next();
        scorchers.push({
            sku: scorcherProduct.ID,
            scorcherPrice: scorcherProduct.custom.scorcherPrice
        });
    }

    Logger.info('Read [' + scorchers.length + '] existing scorchers from category [' + scorcherCategory +'].');

    return scorchers;
}

function readScorchersFromCSV(fileName, headerRows, skuColumn, scorcherPriceColumn) {
    if (!fileName || !skuColumn || !scorcherPriceColumn) {
        throw Error('Missing parameter.'); 
    }
    var filePath = SCORCHERS_DIR + '/' + fileName;
    var importFile = new IO.File(filePath);
    if (!importFile.exists()) {
        throw new Status(Status.ERROR, STATUS_CODES.ERROR, 'Scorchers csv file [' + filePath + '] does not exist.'); 
    }

    var error;
    var count = 0;
    var scorcher;
    var scorchers = [];

    var importReader = new IO.FileReader(importFile);
    var importFileCsvReader = new IO.CSVStreamReader(importReader, ',', '"', headerRows);

    while (scorcher = importFileCsvReader.readNext()) {
        count ++;
        let sku = scorcher[skuColumn];
        let scorcherPrice = scorcher[scorcherPriceColumn];
        if (!sku || !scorcherPrice) {
            error = new Status(Status.ERROR, STATUS_CODES.ERROR,
                'Bad scorcher csv data. Row [' + count + '] does not have required columns: SKU (' + skuColumn + ') and SCORCHER PRICE (' + scorcherPriceColumn +').');
            break;
        }
        scorchers.push({
            sku: sku, 
            scorcherPrice: scorcherPrice
        });
    }

    importFileCsvReader.close();
    importReader.close();

    if (error) {
        throw error;
    }

    Logger.info('Read [' + count + '] scorchers from csv [' + filePath +'].');

    return scorchers;
}


function generateFileForCategoryUnassignments(existingScorcherProducts, storefrontCatalogID, fileName) {
    generatCatalogXML(fileName, storefrontCatalogID, existingScorcherProducts, CATEGORY_UNASSIGNMENT_MODE);
}

function generateFileForCategoryAssignments(scorcherProductsFromCSV, storefrontCatalogID, fileName) {
    generatCatalogXML(fileName, storefrontCatalogID, scorcherProductsFromCSV, CATEGORY_ASSIGNMENT_MODE);
}

function genrateFileForUnAssigningPrice (existingScorcherProducts, masterCatalogID, fileName) {
    generatCatalogXML(fileName, masterCatalogID, existingScorcherProducts, PRICE_UNASSIGNING_MODE);
}

function genrateFileForAssigningPrice (scorcherProductsFromCSV, masterCatalogID, fileName) {
    generatCatalogXML(fileName, masterCatalogID, scorcherProductsFromCSV, PRICE_ASSIGNING_MODE);
}

function generatCatalogXML(fileName, catalogID, scorchers, mode) {
    var dir = new File(SCORCHERS_DIR);
    if (!dir.exists()) {
        dir.mkdirs();
    }
    var file = new File(SCORCHERS_DIR + '/' + fileName)
    if (file.exists()) {
        file.remove();
    } else {
        file.createNewFile();
    }

    var fileWriter = new FileWriter(file, "UTF-8")
    var xsw = new XMLIndentingStreamWriter(fileWriter);
    xsw.setIndent('    ');
    xsw.writeStartDocument();
    xsw.writeStartElement("catalog");
    xsw.writeAttribute("xmlns", "http://www.demandware.com/xml/impex/catalog/2006-10-31");
    xsw.writeAttribute("catalog-id", catalogID);

    scorchers.forEach(scorchers => {
        createProductXML(xsw, scorchers, mode)
    });
    
    xsw.writeEndElement();
    xsw.writeEndDocument();
    xsw.close();
    fileWriter.close();
}

function createProductXML(xsw, scorcher, mode) {
    if (mode === PRICE_UNASSIGNING_MODE || mode === PRICE_ASSIGNING_MODE) {
        xsw.writeStartElement("product");
        xsw.writeAttribute("product-id", scorcher.sku);
            xsw.writeStartElement("custom-attributes");
                xsw.writeStartElement("custom-attribute");
                xsw.writeAttribute("attribute-id", 'scorcherPrice');
                if (mode === PRICE_ASSIGNING_MODE) {
                    xsw.writeCharacters(scorcher.scorcherPrice);
                }
                xsw.writeEndElement();
            xsw.writeEndElement();
        xsw.writeEndElement();
    } else {
        xsw.writeStartElement("category-assignment");
        xsw.writeAttribute("category-id", SCORCHERS_CATEGORY_ID);
        xsw.writeAttribute("product-id", scorcher.sku);
        if (mode === CATEGORY_UNASSIGNMENT_MODE) {
            xsw.writeAttribute("mode", 'delete');
        } else {
            xsw.writeStartElement("position");
                xsw.writeCharacters('auto');
            xsw.writeEndElement();
        }
        xsw.writeEndElement();
    }
}


// TASKS //
module.exports.generateCatalogImportXmls = function (args) {
    var status;

    try {
        var masterCatalogID = args.masterCatalogID;
        var storefrontCatalogID = args.storefrontCatalogID;
        
        if (args.categoryID) {
            SCORCHERS_CATEGORY_ID = args.categoryID;
        }

        if (args.directory) {
            SCORCHERS_DIR =  File.IMPEX + args.directory;
        }
    
        var oldScorchers = readScorchersFromCategory();
        if (oldScorchers) {
            generateFileForCategoryUnassignments(oldScorchers, storefrontCatalogID, args.categoryUnassignmentFileName);
            if (args.priceUnAssignmentFileName) {
                genrateFileForUnAssigningPrice(oldScorchers, masterCatalogID, args.priceUnAssignmentFileName);
            }
        } else {
            Logger.warn('No old scorchers. Skipping import files generation.');
        }
    
        var newScorchers = readScorchersFromCSV(args.csvFileName, args.csvHeaderRows, args.csvSkuColumn, args.csvScorcherPriceColumn);
        if (!newScorchers) {
            throw new Status(Status.ERROR, STATUS_CODES.ERROR, 'No new scorchers.');
        }
        genrateFileForAssigningPrice(newScorchers, masterCatalogID, args.priceAssignmentFileName);
        generateFileForCategoryAssignments(newScorchers, storefrontCatalogID, args.categoryAssignmentFileName);
    
        status = new Status(Status.OK, 'OK', 'Catalog import XMLs were generated successfully.');
    } catch (err) {
        if (err instanceof Status) {
            status = err;
        } else {
            status = new Status(Status.ERROR, STATUS_CODES.ERROR, 'Unexpected error: '
                + err.message + '\n' + err.stack);
        }
    }

    return status;
};


module.exports.cleanScorcherCustomCache = function (args) {
    var status;

    try {
        const Scorchers = require('*/cartridge/scripts/Scorchers');

        Scorchers.cleanCache();

        status = new Status(Status.OK, 'OK', 'Cleaned Scorcher custom cache.');
    } catch (err) {
        if (err instanceof Status) {
            status = err;
        } else {
            status = new Status(Status.ERROR, STATUS_CODES.ERROR, 'Unexpected error: '
                + err.message + '\n' + err.stack);
        }
    }

    return status;
};
