const { randomUUID } = require('crypto')
const db = require('../database')
const bcrypt = require('bcryptjs')
const { generalAccessToken, generalRefreshToken } = require('./jwtService')

const userFields = new Set([
    'name', 'email', 'password', 'isAdmin', 'phone', 'address', 'avatar', 'city',
])
const userColumns = `
    id AS "_id", id, name, email, "isAdmin", phone, address,
    avatar, city, "createdAt", "updatedAt"
`
const loginUserColumns = `${userColumns.replace('"isAdmin"', 'password, "isAdmin"')}`

const mapUser = (user) => user && { ...user, isAdmin: Boolean(user.isAdmin) }
const getUserById = async (id) => {
    const { rows } = await db.query(`SELECT ${userColumns} FROM users WHERE id = $1`, [id])
    return mapUser(rows[0])
}
const getUserByEmail = async (email) => {
    const { rows } = await db.query(`SELECT ${loginUserColumns} FROM users WHERE email = $1`, [email])
    return rows[0] && { ...rows[0], isAdmin: Boolean(rows[0].isAdmin) }
}

const createUser = async (newUser) => {
    const { name, email, password, phone } = newUser
    if (await getUserByEmail(email)) {
        return { status: 'Error', message: 'The email is already' }
    }

    const id = randomUUID()
    const now = new Date().toISOString()
    await db.query(`
        INSERT INTO users (id, name, email, password, phone, "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [id, name ?? null, email, bcrypt.hashSync(password, 10), phone ?? null, now, now])

    return { status: 'OK', message: 'SUCCESS', data: await getUserById(id) }
}

const loginUser = async ({ email, password }) => {
    const user = await getUserByEmail(email)
    if (!user || !bcrypt.compareSync(password, user.password)) {
        return { status: 'Error', message: 'Email hoặc mật khẩu không đúng' }
    }

    const payload = { id: user.id, isAdmin: user.isAdmin }
    return {
        status: 'OK',
        message: 'SUCCESS',
        access_token: await generalAccessToken(payload),
        refresh_token: await generalRefreshToken(payload),
    }
}

const updateUser = async (id, data, allowAdminUpdate = false) => {
    if (!await getUserById(id)) {
        return { status: 'Error', message: 'The user is not defined' }
    }

    const updates = Object.entries(data)
        .filter(([field]) => userFields.has(field) && (allowAdminUpdate || field !== 'isAdmin'))
        .map(([field, value]) => {
            if (field === 'password') {
                return [field, bcrypt.hashSync(value, 10)]
            }
            if (field === 'isAdmin') {
                return [field, Boolean(value)]
            }
            return [field, value]
        })
    if (updates.length) {
        const values = updates.map(([, value]) => value)
        const assignments = updates.map(([field], index) => `"${field}" = $${index + 1}`)
        values.push(new Date().toISOString(), id)
        await db.query(`
            UPDATE users SET ${assignments.join(', ')}, "updatedAt" = $${values.length - 1}
            WHERE id = $${values.length}
        `, values)
    }

    return { status: 'OK', message: 'SUCCESS', data: await getUserById(id) }
}

const deleteUser = async (id) => {
    if (!await getUserById(id)) {
        return { status: 'ERROR', message: 'The user is not defined' }
    }
    await db.query('DELETE FROM users WHERE id = $1', [id])
    return { status: 'OK', message: 'Delete user SUCCESS' }
}

const deleteManyUsers = async (ids) => {
    if (!Array.isArray(ids) || ids.length === 0) {
        return { status: 'OK', message: 'Delete user SUCCESS' }
    }
    const placeholders = ids.map((_, index) => `$${index + 1}`).join(', ')
    await db.query(`DELETE FROM users WHERE id IN (${placeholders})`, ids)
    return { status: 'OK', message: 'Delete user SUCCESS' }
}

const getAllUser = async () => {
    const { rows } = await db.query(`SELECT ${userColumns} FROM users`)
    return { status: 'OK', message: 'SUCCESS', data: rows.map(mapUser) }
}

const getDetailsUser = async (id) => {
    const user = await getUserById(id)
    return user
        ? { status: 'OK', message: 'SUCCESS', data: user }
        : { status: 'ERROR', message: 'The user is not defined' }
}

module.exports = {
    createUser,
    loginUser,
    updateUser,
    deleteUser,
    getAllUser,
    getDetailsUser,
    deleteManyUsers,
}
