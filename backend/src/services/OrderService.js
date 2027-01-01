const { randomUUID } = require('crypto')
const db = require('../database')

const orderColumns = `
    id AS "_id", id, "orderItems", "shippingAddress", "paymentMethod", "itemsPrice",
    "shippingPrice", "totalPrice", "user", "isPaid", "paidAt", "isDelivered",
    "deliveredAt", "createdAt", "updatedAt"
`

const parseJsonValue = (value) => typeof value === 'string' ? JSON.parse(value) : value
const mapOrder = (row) => row && ({
    ...row,
    orderItems: parseJsonValue(row.orderItems),
    shippingAddress: parseJsonValue(row.shippingAddress),
    isPaid: Boolean(row.isPaid),
    isDelivered: Boolean(row.isDelivered),
})

const getOrderById = async (id, client = db, lock = false) => {
    const lockingClause = lock ? ' FOR UPDATE' : ''
    const { rows } = await client.query(
        `SELECT ${orderColumns} FROM orders WHERE id = $1${lockingClause}`,
        [id],
    )
    return mapOrder(rows[0])
}

const calculateOrderPricing = (orderItems) => {
    const linePrices = orderItems.map((item) => {
        const linePrice = Math.round(Number(item.price) * Number(item.amount))
        const discount = Math.min(100, Math.max(0, Number(item.discount) || 0))
        return {
            linePrice,
            discountPrice: Math.round(linePrice * discount / 100),
        }
    })
    const itemsPrice = linePrices.reduce((total, item) => total + item.linePrice, 0)
    const discountPrice = linePrices.reduce((total, item) => total + item.discountPrice, 0)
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
    }
}

class OrderValidationError extends Error {}
class OrderAuthorizationError extends Error {}

const createOrder = async (newOrder) => {
    const {
        orderItems, paymentMethod,
        fullName, address, city, phone, user,
    } = newOrder
    if (!Array.isArray(orderItems) || orderItems.length === 0) {
        return { status: 'Error', message: 'Order items are required' }
    }

    const now = new Date().toISOString()
    try {
        return await db.withTransaction(async (client) => {
            const pricedOrderItems = []
            for (const item of orderItems) {
                const amount = Number(item.amount)
                if (!Number.isInteger(amount) || amount <= 0) {
                    throw new OrderValidationError('Order quantity is invalid')
                }
                const { rows } = await client.query(`
                    SELECT id, name, image, price, discount
                    FROM products WHERE id = $1 FOR UPDATE
                `, [item.product])
                const product = rows[0]
                if (!product) {
                    throw new OrderValidationError(`Sản phẩm với ID ${item.product} không tồn tại`)
                }

                const result = await client.query(`
                    UPDATE products
                    SET "countInStock" = "countInStock" - $1,
                        selled = selled + $1,
                        "updatedAt" = $2
                    WHERE id = $3 AND "countInStock" >= $1
                    RETURNING id
                `, [amount, now, item.product])
                if (result.rowCount === 0) {
                    throw new OrderValidationError(`Sản phẩm với ID: ${item.product} không đủ hàng`)
                }
                pricedOrderItems.push({
                    name: product.name,
                    amount,
                    image: product.image,
                    price: Number(product.price),
                    discount: Number(product.discount) || 0,
                    product: product.id,
                })
            }

            const pricing = calculateOrderPricing(pricedOrderItems)
            const id = randomUUID()
            await client.query(`
                INSERT INTO orders (
                    id, "orderItems", "shippingAddress", "paymentMethod", "itemsPrice",
                    "shippingPrice", "totalPrice", "user", "isPaid", "paidAt",
                    "createdAt", "updatedAt"
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            `, [
                id,
                JSON.stringify(pricedOrderItems),
                JSON.stringify({ fullName, address, city, phone }),
                paymentMethod,
                pricing.itemsPrice,
                pricing.shippingPrice,
                pricing.totalPrice,
                user,
                false,
                null,
                now,
                now,
            ])
            return { status: 'OK', message: 'SUCCESS', data: pricing }
        })
    } catch (error) {
        if (error instanceof OrderValidationError) {
            return { status: 'Error', message: error.message }
        }
        throw error
    }
}

const getDetailsAllOrder = async (id) => {
    const { rows } = await db.query(`SELECT ${orderColumns} FROM orders WHERE "user" = $1`, [id])
    return { status: 'OK', message: 'SUCCESS', data: rows.map(mapOrder) }
}

const getDetailsOrder = async (id) => {
    const order = await getOrderById(id)
    return order
        ? { status: 'OK', message: 'SUCCESS', data: order }
        : { status: 'OK', message: 'The product is not defined' }
}

const cancelOrderDetails = async (id, requesterId, isAdmin = false) => {
    const now = new Date().toISOString()
    try {
        return await db.withTransaction(async (client) => {
            const order = await getOrderById(id, client, true)
            if (!order) {
                throw new OrderValidationError('The order is not defined')
            }
            if (!isAdmin && order.user !== requesterId) {
                throw new OrderAuthorizationError('Not authorized to cancel this order')
            }

            for (const item of order.orderItems) {
                const result = await client.query(`
                    UPDATE products
                    SET "countInStock" = "countInStock" + $1,
                        selled = selled - $1,
                        "updatedAt" = $2
                    WHERE id = $3 AND selled >= $1
                    RETURNING id
                `, [item.amount, now, item.product])
                if (result.rowCount === 0) {
                    throw new OrderValidationError(`Sản phẩm với ID ${item.product} không tồn tại`)
                }
            }
            await client.query('DELETE FROM orders WHERE id = $1', [id])
            return { status: 'OK', message: 'SUCCESS', data: order }
        })
    } catch (error) {
        if (error instanceof OrderAuthorizationError) {
            return { status: 'Error', message: error.message }
        }
        if (error instanceof OrderValidationError) {
            return { status: 'Error', message: error.message }
        }
        throw error
    }
}

const getAllOrders = async () => {
    const { rows } = await db.query(`SELECT ${orderColumns} FROM orders`)
    return { status: 'OK', message: 'SUCCESS', data: rows.map(mapOrder) }
}

module.exports = {
    createOrder,
    getDetailsAllOrder,
    getDetailsOrder,
    cancelOrderDetails,
    getAllOrders,
}
