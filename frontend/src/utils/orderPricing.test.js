import { calculateOrderPricing } from './orderPricing'

test('calculates subtotal, discount, and shipping consistently', () => {
    expect(calculateOrderPricing([
        { price: 250000, amount: 2, discount: 10 },
    ])).toEqual({
        itemsPrice: 500000,
        discountPrice: 50000,
        shippingPrice: 0,
        totalPrice: 450000,
        itemDiscounts: [50000],
    })

    expect(calculateOrderPricing([
        { price: 100000, amount: 1, discount: 10 },
    ])).toEqual({
        itemsPrice: 100000,
        discountPrice: 10000,
        shippingPrice: 20000,
        totalPrice: 110000,
        itemDiscounts: [10000],
    })

    expect(calculateOrderPricing([
        { price: 200000, amount: 1, discount: 0 },
    ]).shippingPrice).toBe(10000)
})

test('empty carts do not charge shipping and discounts stay within 0-100%', () => {
    expect(calculateOrderPricing([]).totalPrice).toBe(0)
    expect(calculateOrderPricing([
        { price: 100, amount: 1, discount: 150 },
    ]).discountPrice).toBe(100)
    expect(calculateOrderPricing([
        { price: 100, amount: 1, discount: -5 },
    ]).discountPrice).toBe(0)
})
