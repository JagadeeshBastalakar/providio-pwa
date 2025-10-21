'use strict';

var _super = module.superModule;

module.exports = function (object, quantity, minOrderQuantity, availabilityModel) {
    _super.call(this, object, quantity, minOrderQuantity, availabilityModel);
    if (dw.system.Site.getCurrent().getCustomPreferenceValue('enableCustomQuantitySelector') && availabilityModel) {
        var Resource = require('dw/web/Resource');
        var productQuantity = quantity ? parseInt(quantity, 10) : minOrderQuantity;
        var availabilityModelLevels = availabilityModel.getAvailabilityLevels(productQuantity);
        if (availabilityModelLevels.notAvailable.value > 0) {
            var msg;

            if (availabilityModelLevels.notAvailable.value === productQuantity) {
                msg = Resource.msg('label.not.available', 'common', null);
            } else {
                msg = Resource.msgf(
                    'label.quantity.out.ofstock',
                    'common',
                    null,
                    availabilityModelLevels.inStock.value
                )
            }
            object.availability.customQtyMessage = msg;
        }
    }
};
