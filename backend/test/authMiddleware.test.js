const assert = require('node:assert/strict')
const { test } = require('node:test')
const jwt = require('jsonwebtoken')

process.env.ACCESS_TOKEN = 'middleware-test-secret'

const {
    authMiddleware,
    authTokenMiddleware,
    authUserMiddleware,
} = require('../src/middleware/authMiddleware')

const invoke = (middleware, token, params = {}) => {
    let status
    let nextCalled = false
    const req = {
        headers: token ? { authorization: `Bearer ${token}` } : {},
        params,
        body: {},
    }
    const res = {
        status(code) {
            status = code
            return this
        },
        json() {
            return this
        },
    }
    middleware(req, res, () => {
        nextCalled = true
    })
    return { status, nextCalled }
}

test('auth middleware rejects missing and invalid access tokens', () => {
    assert.deepEqual(invoke(authTokenMiddleware), { status: 401, nextCalled: false })
    assert.deepEqual(invoke(authTokenMiddleware, 'invalid-token'), { status: 401, nextCalled: false })
})

test('admin routes reject regular users and accept admins', () => {
    const userToken = jwt.sign({ id: 'user-1', isAdmin: false }, process.env.ACCESS_TOKEN)
    const adminToken = jwt.sign({ id: 'admin-1', isAdmin: true }, process.env.ACCESS_TOKEN)

    assert.deepEqual(invoke(authMiddleware, userToken), { status: 403, nextCalled: false })
    assert.deepEqual(invoke(authMiddleware, adminToken), { status: undefined, nextCalled: true })
})

test('user routes allow only the matching user or an admin', () => {
    const userToken = jwt.sign({ id: 'user-1', isAdmin: false }, process.env.ACCESS_TOKEN)
    const adminToken = jwt.sign({ id: 'admin-1', isAdmin: true }, process.env.ACCESS_TOKEN)

    assert.deepEqual(invoke(authUserMiddleware, userToken, { id: 'user-1' }), {
        status: undefined,
        nextCalled: true,
    })
    assert.deepEqual(invoke(authUserMiddleware, userToken, { id: 'user-2' }), {
        status: 403,
        nextCalled: false,
    })
    assert.deepEqual(invoke(authUserMiddleware, adminToken, { id: 'user-2' }), {
        status: undefined,
        nextCalled: true,
    })
})
