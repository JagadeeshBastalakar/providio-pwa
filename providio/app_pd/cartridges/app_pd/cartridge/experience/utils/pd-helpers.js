/**
 * Accepts button key and converts to classname
 * @param {string} buttonType - pass the key valus
 * @returns {string} string class names of the button
 */
function buttonTypeClass(buttonType) {
    var buttonTypeMap = {
        btn_Red: 'btn-primary',
        btn_Black: 'btn-secondary',
        btn_White: 'btn-tertiary'
    };
    return buttonType ? buttonTypeMap[buttonType] : '';
}

module.exports = {
    buttonTypeClass: buttonTypeClass
};
