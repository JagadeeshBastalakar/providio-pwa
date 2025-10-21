'use strict';

/**
 * Get category url
 * @param {dw.catalog.Category} category - Current category
 * @returns {string} - Url of the category
 */
function getCategoryUrl(category) {
    var URLUtils = require('dw/web/URLUtils');
    return category.custom && 'alternativeUrl' in category.custom && category.custom.alternativeUrl ?
        (category.custom.alternativeUrl.toString()).replace(/&amp;/g, '&') :
        URLUtils.url('Search-Show', 'cgid', category.getID()).toString();
}

/**
 * Retrieves thumbnail image URL
 * @param {dw.catalog.Category} category - Subject category
 * @return {string} - Banner's image URL
 */
function getThumbnailImageUrl(category) {
    var url = null;
    if (category.thumbnail) {
        url = category.thumbnail.getURL();
    }
    return url;
}

/**
 * Retrieves image URL
 * @param {dw.catalog.Category} category - Subject category
 * @return {string} - Banner's image URL
 */
function getImageUrl(category) {
    var url = null;
    if (category.image) {
        url = category.image.getURL();
    }
    return url;
}

/**
 * Returns custom values of type object
 * @param {Object} customObj : Non primitive data type object.
 * @returns {Object} custom values
 */
function getCustomValues(customObj) {
    var enumValue = require('dw/value/EnumValue');
    var MarkupText = require('dw/content/MarkupText');
    var MediaFile = require('dw/content/MediaFile');
    if (customObj instanceof enumValue || customObj instanceof MarkupText) {
        return customObj.toString();
    } else if (customObj instanceof MediaFile) {
        return customObj.absURL.toString();
    } else if (Object.keys(customObj).length > 0) {
        var arr = [];
        Object.keys(customObj).forEach(function (key) {
            // eslint-disable-next-line no-prototype-builtins
            if (typeof customObj[key] !== 'function' && customObj.hasOwnProperty(key)) {
                arr.push(customObj[key].toString());
            }
        });
        return arr;
    }

    return customObj.toString();
}

/**
 * Returns all custom properties in JSON format
 * @param {Object} obj - Object
 * @returns {JSON} JSON of all the custom properties of respective object
 */
function getAllCustomProps(obj) {
    var customPropsJSON = {};
    if (obj) {
        Object.keys(obj.custom).forEach(function (key) {
            if (typeof this.custom[key] !== 'function') {
                if (typeof this.custom[key] === 'object') {
                    customPropsJSON[key] = getCustomValues(this.custom[key]);
                } else if (typeof this.custom[key] === 'boolean') {
                    customPropsJSON[key] = this.custom[key];
                } else {
                    customPropsJSON[key] = this.custom[key].toString();
                }
            }
        }, obj);
    }

    return customPropsJSON;
}

/**
 * Converts a given category from dw.catalog.Category to plain object
 * @param {dw.catalog.Category} category - A single category
 * @returns {Object} plain object that represents a category
 */
function categoryToObject(category, catlevel) {
    if (!category.custom || !category.custom.showInMenu) {
        return null;
    }
    var result = {
        name: category.getDisplayName(),
        url: getCategoryUrl(category),
        imageUrl: getImageUrl(category),
        thumbnailImageUrl: getThumbnailImageUrl(category),
        customProps: getAllCustomProps(category),
        id: category.ID,
        parent: category.parent.ID,
        catlevel: catlevel
    };
    var subCategories = category.hasOnlineSubCategories() ?
        category.getOnlineSubCategories() : null;

    if (subCategories) {
        var collections = require('*/cartridge/scripts/util/collections');
        catlevel++;
        collections.forEach(subCategories, function (subcategory) {
            var converted = null;
            if (subcategory.hasOnlineProducts() || subcategory.hasOnlineSubCategories()) {
                converted = categoryToObject(subcategory, catlevel);
            }
            if (converted) {
                if (!result.subCategories) {
                    result.subCategories = [];
                }
                result.subCategories.push(converted);
            }
        });
        if (result.subCategories) {
            result.complexSubCategories = result.subCategories.some(function (item) {
                return !!item.subCategories;
            });
        }
    }

    return result;
}


/**
 * Represents a single category with all of it's children
 * @param {dw.util.ArrayList<dw.catalog.Category>} items - Top level categories
 * @constructor
 */
function categories(items) {
    var collections = require('*/cartridge/scripts/util/collections');
    this.categories = [];
    collections.forEach(items, function (item) {
        if (item.custom && item.custom.showInMenu &&
            (item.hasOnlineProducts() || item.hasOnlineSubCategories())) {
            this.categories.push(categoryToObject(item, 1)); // passing 1 as it is level 1 category
        }
    }, this);
}

module.exports = categories;
