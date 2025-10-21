/**
 * Update Form fields based on Google Address Suggestion
 * @param address - address(Shipping or Billing)
 * */

export const updateFieldsWithGoogleAddSuggestions = (address) => {
    Object.keys(address).forEach((addressKey) => {
        const inputValue = {
            firstName: document.getElementById('firstName')?.value,
            lastName: document.getElementById('lastName')?.value,
            address1: document.getElementById('address1')?.value,
            city: document.getElementById('city')?.value,
            stateCode: document.getElementById('stateCode')?.value,
            postalCode: document.getElementById('postalCode')?.value,
            countryCode: document.getElementById('countryCode')?.value,
            phone: document.getElementById('phone')?.value
        }[addressKey]

        if (
            addressKey == 'addressId' ||
            addressKey == 'preffered' ||
            addressKey == 'creationDate' ||
            addressKey == 'fullName' ||
            addressKey == 'lastModified'
        ) {
            return address[addressKey]
        } else {
            address[addressKey] = inputValue
        }
    })
}
