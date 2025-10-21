'use strict';

var HEADER_VALUES = {
    ID: 'id',
    NAME: 'title',
    DESCRIPTION: 'description',
    PRODUCT_LINK: 'link',
    IMAGE: 'image_link',
    AVAILABILITY: 'availability',
    PRICE: 'Price',
    GOOGLE_PRODUCT_CATEGORY: 'google_product_category',
    PRODUCT_TYPE: 'product_type',
    BRAND: 'brand',
    GTIN: 'gtin',
    CONDITION: 'condition',
    AGE_GROUP: 'age_group',
    QUANTITY: 'quantity',
    COLOR: 'color',
    GENDER: 'gender',
    SIZE: 'size',
    ITEM_GROUP_ID: 'item_group_id',
    SALE: 'sale',
    PRODUCT_TAGS: 'product-tags'
};

var FILE_SEPARATOR = '|';

var FILE_DELIMITER = '|';

module.exports = {
    HEADER_VALUES: HEADER_VALUES,
    FILE_SEPARATOR: FILE_SEPARATOR,
    FILE_DELIMITER: FILE_DELIMITER
};
