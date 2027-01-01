const { Pool } = require('pg')

if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL must be configured before starting the backend')
}

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 10000,
})

const initDatabase = async () => {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS products (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL UNIQUE,
            image TEXT NOT NULL,
            type TEXT NOT NULL,
            price DOUBLE PRECISION NOT NULL,
            "countInStock" INTEGER NOT NULL,
            rating DOUBLE PRECISION NOT NULL,
            description TEXT,
            discount DOUBLE PRECISION,
            selled INTEGER NOT NULL DEFAULT 0,
            "createdAt" TEXT NOT NULL,
            "updatedAt" TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT,
            email TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            "isAdmin" BOOLEAN NOT NULL DEFAULT FALSE,
            phone TEXT,
            address TEXT,
            avatar TEXT,
            city TEXT,
            "createdAt" TEXT NOT NULL,
            "updatedAt" TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS orders (
            id TEXT PRIMARY KEY,
            "orderItems" JSONB NOT NULL,
            "shippingAddress" JSONB NOT NULL,
            "paymentMethod" TEXT NOT NULL,
            "itemsPrice" DOUBLE PRECISION NOT NULL,
            "shippingPrice" DOUBLE PRECISION NOT NULL,
            "totalPrice" DOUBLE PRECISION NOT NULL,
            "user" TEXT NOT NULL,
            "isPaid" BOOLEAN NOT NULL DEFAULT FALSE,
            "paidAt" TEXT,
            "isDelivered" BOOLEAN NOT NULL DEFAULT FALSE,
            "deliveredAt" TEXT,
            "createdAt" TEXT NOT NULL,
            "updatedAt" TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS orders_user_idx ON orders("user");
    `)
}

const query = (text, values) => pool.query(text, values)

const withTransaction = async (callback) => {
    const client = await pool.connect()
    try {
        await client.query('BEGIN')
        const result = await callback(client)
        await client.query('COMMIT')
        return result
    } catch (error) {
        try {
            await client.query('ROLLBACK')
        } catch (rollbackError) {
            console.error('Failed to roll back database transaction:', rollbackError)
        }
        throw error
    } finally {
        client.release()
    }
}

module.exports = { pool, query, withTransaction, initDatabase }
