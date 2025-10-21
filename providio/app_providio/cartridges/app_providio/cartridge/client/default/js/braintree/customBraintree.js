'use strict';

module.exports = {

    formClose: function () {
        $('.braintreeCreditCardBtn-close').on('click', function () {
            var $addNewCardButton = document.querySelector('.braintreeAddNewCard');
            var $addNewCardBlock = document.querySelector('.braintreeAddNewCardBlock');
            $addNewCardButton.style.display = 'inline-block';
            $addNewCardBlock.style.display = 'none';
        });
    }

};
