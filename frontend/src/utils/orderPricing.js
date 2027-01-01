const clampDiscount = (discount) => Math.min(100, Math.max(0, Number(discount) || 0))

export const calculateOrderPricing = (orderItems = []) => {
    const items = Array.isArray(orderItems) ? orderItems : []
    const lineItems = items.map((item) => {
        const price = Math.max(0, Number(item?.price) || 0)
        const amount = Math.max(0, Math.trunc(Number(item?.amount) || 0))
        const linePrice = Math.round(price * amount)
        const discountPrice = Math.round(linePrice * clampDiscount(item?.discount) / 100)
        return { linePrice, discountPrice }
    })
    const itemsPrice = lineItems.reduce((total, item) => total + item.linePrice, 0)
    const discountPrice = lineItems.reduce((total, item) => total + item.discountPrice, 0)
    const shippingPrice = itemsPrice === 0
        ? 0
        : itemsPrice >= 500000
            ? 0
            : itemsPrice >= 200000
                ? 10000
                : 20000

    return {
        itemsPrice,
        discountPrice,
        shippingPrice,
        totalPrice: Math.max(0, itemsPrice + shippingPrice - discountPrice),
        itemDiscounts: lineItems.map((item) => item.discountPrice),
    }
}
