const assert = require('node:assert/strict')
const { after, before, test } = require('node:test')
const { randomUUID } = require('node:crypto')
const path = require('node:path')

require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') })

process.env.ACCESS_TOKEN = 'test-access-secret'
process.env.REFRESH_TOKEN = 'test-refresh-secret'

const db = require('../src/database')
const OrderController = require('../src/controllers/OrderController')
const ProductService = require('../src/services/ProductService')
const UserService = require('../src/services/UserService')
const OrderService = require('../src/services/OrderService')

const testId = randomUUID()
const productName = `Test keyboard ${testId}`
const userEmail = `test-${testId}@example.com`
const userId = `test-user-${testId}`
let productId

before(async () => {
    await db.initDatabase()
})

after(async () => {
    await db.query('DELETE FROM orders WHERE "user" = $1', [userId])
    if (productId) {
        await db.query('DELETE FROM products WHERE id = $1', [productId])
    }
    await db.query('DELETE FROM users WHERE email = $1', [userEmail])
    await db.pool.end()
})

test('products and users persist with API-compatible IDs', async () => {
    const createdProduct = await ProductService.createProduct({
        name: productName,
        image: 'keyboard.png',
        type: 'Keyboard',
        price: 100,
        countInStock: 8,
        rating: 5,
    })
    assert.equal(createdProduct.status, 'OK')
    assert.equal(createdProduct.data._id, createdProduct.data.id)
    productId = createdProduct.data.id

    const duplicate = await ProductService.createProduct({
        name: productName,
        image: 'other.png',
        type: 'Keyboard',
        price: 100,
        countInStock: 1,
        rating: 5,
    })
    assert.equal(duplicate.status, 'Error')
    assert.equal((await ProductService.getAllProduct(10, 0, null, ['name', productName])).total, 1)

    const createdUser = await UserService.createUser({
        name: 'Test user',
        email: userEmail,
        password: 'password123',
    })
    assert.equal(createdUser.status, 'OK')
    assert.equal(createdUser.data._id, createdUser.data.id)
    assert.equal((await UserService.loginUser({
        email: userEmail,
        password: 'password123',
    })).status, 'OK')
})

test('orders update inventory atomically and restore stock on cancellation', async () => {
    const product = (await ProductService.getDetailsProduct(productId)).data
    const newOrder = {
        orderItems: [{ product: product.id, amount: 3, name: product.name, image: product.image, price: product.price }],
        paymentMethod: 'Cash',
        itemsPrice: 300,
        shippingPrice: 0,
        totalPrice: 300,
        fullName: 'Test user',
        address: 'Test street',
        city: 'Test city',
        phone: '0000000000',
        user: userId,
    }

    const tamperedOrder = {
        ...newOrder,
        itemsPrice: 1,
        shippingPrice: 0,
        totalPrice: 1,
        isPaid: true,
        paidAt: new Date().toISOString(),
        user: 'attacker-user',
        orderItems: [{ ...newOrder.orderItems[0], price: 1, discount: 100 }],
    }
    let createStatus
    let createResponse
    await OrderController.createOrder({
        body: tamperedOrder,
        authUser: { id: userId, isAdmin: false },
    }, {
        status(code) {
            createStatus = code
            return this
        },
        json(response) {
            createResponse = response
            return this
        },
    })
    assert.equal(createStatus, 200)
    assert.equal(createResponse.status, 'OK')
    assert.equal((await ProductService.getDetailsProduct(product.id)).data.countInStock, 5)

    const order = (await OrderService.getDetailsAllOrder(userId)).data[0]
    assert.equal(order.orderItems[0].amount, 3)
    assert.equal(order.orderItems[0].price, product.price)
    assert.equal(order.totalPrice, 20300)
    assert.equal(order.isPaid, false)
    assert.equal(order.user, userId)
    assert.equal((await OrderService.cancelOrderDetails(order.id, 'another-user')).status, 'Error')
    assert.equal((await ProductService.getDetailsProduct(product.id)).data.countInStock, 5)
    assert.equal((await OrderService.cancelOrderDetails(order.id, userId)).status, 'OK')
    assert.equal((await ProductService.getDetailsProduct(product.id)).data.countInStock, 8)
    assert.equal((await OrderService.getDetailsAllOrder(userId)).data.length, 0)

    const insufficientOrder = {
        ...newOrder,
        orderItems: [
            { product: product.id, amount: 2 },
            { product: 'missing-product', amount: 1 },
        ],
    }
    assert.equal((await OrderService.createOrder(insufficientOrder)).status, 'Error')
    assert.equal((await ProductService.getDetailsProduct(product.id)).data.countInStock, 8)
    assert.equal((await OrderService.getDetailsAllOrder(userId)).data.length, 0)
})
