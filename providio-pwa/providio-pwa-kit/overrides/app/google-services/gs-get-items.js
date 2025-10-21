export const gsGetItems = async (basket, site) => {
    const items = []
    basket?.productItems?.forEach((productItem, index) => {
        const productObject = {
            item_id: productItem.productId,
            item_name: productItem.productName,
            affiliation: site?.id || basket?.siteId,
            price: productItem.price,
            item_brand: '',
            item_variant: '',
            index: index + 1,
            quantity: productItem.quantity,
            discount: productItem.priceAfterItemDiscount
        }
        items.push(productObject)
    })

    return items
}
