const jwt = require('jsonwebtoken')

const reject = (res, status = 401) => res.status(status).json({
    message: 'Authentication required',
    status: 'Error',
})

const authenticate = (req, res, next) => {
    const header = req.headers.token || req.headers.authorization
    const token = typeof header === 'string' && header.startsWith('Bearer ')
        ? header.slice(7)
        : header
    if (!token || !process.env.ACCESS_TOKEN) {
        return reject(res)
    }

    try {
        req.authUser = jwt.verify(token, process.env.ACCESS_TOKEN)
        return next()
    } catch {
        return reject(res)
    }
}

const authTokenMiddleware = authenticate

const authMiddleware = (req, res, next) => authenticate(req, res, () => {
    if (req.authUser?.isAdmin) {
        return next()
    }
    return reject(res, 403)
})

const authUserMiddleware = (req, res, next) => authenticate(req, res, () => {
    const requestedUserId = req.params.id || req.body?.user
    if (req.authUser?.isAdmin || (requestedUserId && req.authUser?.id === requestedUserId)) {
        return next()
    }
    return reject(res, 403)
})

module.exports = {
    authMiddleware,
    authTokenMiddleware,
    authUserMiddleware,
}
