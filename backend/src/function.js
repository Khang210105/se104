const jwt = require('jsonwebtoken')
const { attachDatabasePool } = require('@neon/functions')
const { initDatabase, pool } = require('./database')
const UserController = require('./controllers/UserController')
const ProductController = require('./controllers/ProductController')
const OrderController = require('./controllers/OrderController')

attachDatabasePool(pool)

let databaseReady
const routeDefinitions = [
    { method: 'POST', path: /^\/api\/user\/sign-up$/, controller: UserController.createUser },
    { method: 'POST', path: /^\/api\/user\/sign-in$/, controller: UserController.loginUser },
    { method: 'POST', path: /^\/api\/user\/log-out$/, controller: UserController.logoutUser },
    { method: 'POST', path: /^\/api\/user\/refresh-token$/, controller: UserController.refreshToken },
    { method: 'PUT', path: /^\/api\/user\/update-user\/([^/]+)$/, params: ['id'], auth: 'user', controller: UserController.updateUser },
    { method: 'DELETE', path: /^\/api\/user\/delete-user\/([^/]+)$/, params: ['id'], auth: 'user', controller: UserController.deleteUser },
    { method: 'GET', path: /^\/api\/user\/getAll$/, auth: 'admin', controller: UserController.getAllUser },
    { method: 'GET', path: /^\/api\/user\/get-details\/([^/]+)$/, params: ['id'], auth: 'user', controller: UserController.getDetailsUser },
    { method: 'POST', path: /^\/api\/user\/delete-many$/, auth: 'admin', controller: UserController.deleteMany },
    { method: 'POST', path: /^\/api\/product\/create$/, auth: 'admin', controller: ProductController.createProduct },
    { method: 'PUT', path: /^\/api\/product\/update\/([^/]+)$/, params: ['id'], auth: 'admin', controller: ProductController.updateProduct },
    { method: 'GET', path: /^\/api\/product\/get-details\/([^/]+)$/, params: ['id'], controller: ProductController.getDetailsProduct },
    { method: 'DELETE', path: /^\/api\/product\/delete\/([^/]+)$/, params: ['id'], auth: 'admin', controller: ProductController.deleteProduct },
    { method: 'GET', path: /^\/api\/product\/get-all$/, controller: ProductController.getAllProduct },
    { method: 'POST', path: /^\/api\/product\/delete-many$/, auth: 'admin', controller: ProductController.deleteMany },
    { method: 'GET', path: /^\/api\/product\/get-all-type$/, controller: ProductController.getAllType },
    { method: 'POST', path: /^\/api\/order\/create$/, auth: 'token', controller: OrderController.createOrder },
    { method: 'GET', path: /^\/api\/order\/get-all-order\/([^/]+)$/, params: ['id'], auth: 'user', controller: OrderController.getDetailsAllOrder },
    { method: 'GET', path: /^\/api\/order\/get-details-order\/([^/]+)$/, params: ['id'], auth: 'token', controller: OrderController.getDetailsOrder },
    { method: 'DELETE', path: /^\/api\/order\/cancel-order\/([^/]+)$/, params: ['id'], auth: 'token', controller: OrderController.cancelOrderDetails },
    { method: 'GET', path: /^\/api\/order\/get-all-order$/, auth: 'admin', controller: OrderController.getAllOrders },
]

const responseJson = (body, status, headers = {}) => new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
})

const parseCookies = (header = '') => Object.fromEntries(
    header.split(';').flatMap((part) => {
        const separator = part.indexOf('=')
        if (separator < 0) return []
        const name = part.slice(0, separator).trim()
        try {
            return [[name, decodeURIComponent(part.slice(separator + 1).trim())]]
        } catch {
            return [[name, '']]
        }
    }),
)

const serializeCookie = (name, value, options, clear = false) => {
    const parts = [`${name}=${encodeURIComponent(clear ? '' : value)}`]
    if (options.path) parts.push(`Path=${options.path}`)
    if (options.maxAge !== undefined) parts.push(`Max-Age=${clear ? 0 : Math.floor(options.maxAge / 1000)}`)
    if (options.httpOnly) parts.push('HttpOnly')
    if (options.secure) parts.push('Secure')
    if (options.sameSite) parts.push(`SameSite=${options.sameSite[0].toUpperCase()}${options.sameSite.slice(1)}`)
    return parts.join('; ')
}

const getQuery = (searchParams) => {
    const query = {}
    for (const key of new Set(searchParams.keys())) {
        const values = searchParams.getAll(key)
        query[key] = values.length > 1 ? values : values[0]
    }
    return query
}

const allowedOrigins = () => {
    const configured = (process.env.CORS_ORIGINS || '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
    if (process.env.NODE_ENV !== 'production') {
        configured.push('http://localhost:3000', 'http://127.0.0.1:3000')
    }
    return new Set(configured)
}

const corsHeaders = (origin) => {
    const headers = new Headers({ Vary: 'Origin' })
    if (origin && allowedOrigins().has(origin)) {
        headers.set('Access-Control-Allow-Origin', origin)
        headers.set('Access-Control-Allow-Credentials', 'true')
        headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, Token')
        headers.set('Access-Control-Max-Age', '600')
    }
    return headers
}

const authorize = (request, policy, route) => {
    if (!policy || policy === 'public') return { ok: true, user: null }
    const header = request.headers.get('token') || request.headers.get('authorization')
    const token = header?.startsWith('Bearer ') ? header.slice(7) : header
    if (!token || !process.env.ACCESS_TOKEN) return { ok: false, status: 401 }
    try {
        const user = jwt.verify(token, process.env.ACCESS_TOKEN)
        if (policy === 'admin' && !user.isAdmin) return { ok: false, status: 403 }
        if (policy === 'user') {
            const requestedUserId = route.params?.includes('id')
                ? decodeURIComponent(route.match[1])
                : null
            if (!user.isAdmin && requestedUserId !== user.id) {
                return { ok: false, status: 403 }
            }
        }
        return { ok: true, user }
    } catch {
        return { ok: false, status: 401 }
    }
}

const runController = async (controller, request, route, user, url) => {
    let status = 200
    let body
    const headers = {}
    const cookies = []
    const params = {}
    route.params?.forEach((name, index) => {
        params[name] = decodeURIComponent(route.match[index + 1])
    })
    let requestBody = {}
    if (!['GET', 'HEAD'].includes(request.method) && request.headers.get('content-type')?.includes('application/json')) {
        try {
            requestBody = await request.json()
        } catch {
            return responseJson({ status: 'Error', message: 'Invalid JSON body' }, 400)
        }
    }

    const req = {
        method: request.method,
        params,
        query: getQuery(url.searchParams),
        body: requestBody,
        cookies: parseCookies(request.headers.get('cookie') || ''),
        headers: Object.fromEntries(request.headers.entries()),
        authUser: user,
    }
    const res = {
        status(code) {
            status = code
            return this
        },
        json(value) {
            body = value
            return this
        },
        cookie(name, value, options = {}) {
            cookies.push(serializeCookie(name, value, options))
            return this
        },
        clearCookie(name, options = {}) {
            cookies.push(serializeCookie(name, '', options, true))
            return this
        },
    }

    await controller(req, res)
    if (cookies.length) headers['Set-Cookie'] = cookies
    return responseJson(body ?? null, status, headers)
}

module.exports = async (request) => {
    const url = new URL(request.url)
    const origin = request.headers.get('origin')
    const headers = corsHeaders(origin)
    if (origin && !headers.has('Access-Control-Allow-Origin')) {
        return responseJson({ status: 'Error', message: 'Origin not allowed' }, 403)
    }
    if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers })
    }

    try {
        const route = routeDefinitions
            .filter((definition) => definition.method === request.method)
            .map((definition) => ({ ...definition, match: url.pathname.match(definition.path) }))
            .find((definition) => definition.match)
        if (!route) {
            return responseJson({ status: 'Error', message: 'Not found' }, 404, headers)
        }

        let user = null
        if (route.auth) {
            const result = authorize(request, route.auth, route)
            if (!result.ok) {
                return responseJson(
                    { status: 'Error', message: result.status === 403 ? 'Forbidden' : 'Authentication required' },
                    result.status,
                    headers,
                )
            }
            user = result.user
        }

        if (!databaseReady) databaseReady = initDatabase()
        await databaseReady
        const response = await runController(route.controller, request, route, user, url)
        for (const [name, value] of headers) {
            response.headers.set(name, value)
        }
        return response
    } catch (error) {
        console.error('Function request failed:', error)
        return responseJson({ status: 'Error', message: 'Internal server error' }, 500, headers)
    }
}
