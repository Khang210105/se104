const { randomUUID } = require('crypto')
const db = require('../database')

const productFields = new Set([
    'name', 'image', 'type', 'price', 'countInStock', 'rating',
    'description', 'discount', 'selled',
])
const productColumns = `
    id AS "_id", id, name, image, type, price, "countInStock", rating,
    description, discount, selled, "createdAt", "updatedAt"
`

const getProductById = async (id) => {
    const { rows } = await db.query(`SELECT ${productColumns} FROM products WHERE id = $1`, [id])
    return rows[0] ?? null
}

const createProduct = async (newProduct) => {
    const { name, image, type, price, countInStock, rating, description, discount } = newProduct
    const existing = await db.query('SELECT 1 FROM products WHERE name = $1', [name])
    if (existing.rowCount) {
        return { status: 'Error', message: 'The name of product is already' }
    }

    const id = randomUUID()
    const now = new Date().toISOString()
    const { rows } = await db.query(`
        INSERT INTO products (
            id, name, image, type, price, "countInStock", rating,
            description, discount, "createdAt", "updatedAt"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING ${productColumns}
    `, [
        id, name, image, type, Number(price), Number(countInStock), Number(rating),
        description ?? null, discount === undefined ? null : Number(discount), now, now,
    ])

    return { status: 'OK', message: 'SUCCESS', data: rows[0] }
}

const updateProduct = async (id, data) => {
    const product = await getProductById(id)
    if (!product) {
        return { status: 'OK', message: 'The product is not defined' }
    }

    const updates = Object.entries(data).filter(([field]) => productFields.has(field))
    if (updates.length) {
        const values = updates.map(([, value]) => value)
        const assignments = updates.map(([field], index) => `"${field}" = $${index + 1}`)
        values.push(new Date().toISOString(), id)
        await db.query(`
            UPDATE products SET ${assignments.join(', ')}, "updatedAt" = $${values.length - 1}
            WHERE id = $${values.length}
        `, values)
    }

    return { status: 'OK', message: 'SUCCESS', data: await getProductById(id) }
}

const deleteProduct = async (id) => {
    if (!await getProductById(id)) {
        return { status: 'OK', message: 'The product is not defined' }
    }
    await db.query('DELETE FROM products WHERE id = $1', [id])
    return { status: 'OK', message: 'Delete product SUCCESS' }
}

const deleteManyProducts = async (ids) => {
    if (!Array.isArray(ids) || ids.length === 0) {
        return { status: 'OK', message: 'Delete product SUCCESS' }
    }
    const placeholders = ids.map((_, index) => `$${index + 1}`).join(', ')
    await db.query(`DELETE FROM products WHERE id IN (${placeholders})`, ids)
    return { status: 'OK', message: 'Delete product SUCCESS' }
}

const getAllProduct = async (limit, page, sort, filter) => {
    const conditions = []
    const values = []
    if (Array.isArray(filter) && ['name', 'type'].includes(filter[0]) && filter[1]) {
        conditions.push(`"${filter[0]}" ILIKE $${values.length + 1}`)
        values.push(`%${String(filter[1])}%`)
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
    const totalResult = await db.query(
        `SELECT COUNT(*) AS total FROM products ${where}`,
        values,
    )
    const totalProduct = Number(totalResult.rows[0].total)

    let orderBy = ''
    if (Array.isArray(sort) && productFields.has(sort[1])) {
        const direction = String(sort[0]).toLowerCase() === 'desc' ? 'DESC' : 'ASC'
        orderBy = `ORDER BY "${sort[1]}" ${direction}`
    }

    let query = `SELECT ${productColumns} FROM products ${where} ${orderBy}`
    const queryValues = [...values]
    if (limit) {
        queryValues.push(limit, Math.max(0, page) * limit)
        query += ` LIMIT $${queryValues.length - 1} OFFSET $${queryValues.length}`
    }
    const { rows: products } = await db.query(query, queryValues)

    return {
        status: 'OK',
        message: 'SUCCESS',
        data: products,
        total: totalProduct,
        pageCurrent: Number(page + 1),
        totalPage: limit ? Math.ceil(totalProduct / limit) : 1,
    }
}

const getDetailsProduct = async (id) => {
    const product = await getProductById(id)
    return product
        ? { status: 'OK', message: 'SUCCESS', data: product }
        : { status: 'OK', message: 'The product is not defined' }
}

const getAllType = async () => {
    const { rows } = await db.query('SELECT DISTINCT type FROM products')
    return { status: 'OK', message: 'SUCCESS', data: rows.map(({ type }) => type) }
}

module.exports = {
    createProduct,
    updateProduct,
    getDetailsProduct,
    deleteProduct,
    getAllProduct,
    deleteManyProducts,
    getAllType,
}
