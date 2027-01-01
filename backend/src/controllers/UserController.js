const UserService = require('../services/UserService');
const JWTService = require('../services/jwtService');

const createUser = async (req, res) => {
    try {
        const { name, email, password, confirmPassword, phone } = req.body || {}
        const reg = /^\w+([-+.']\w+)*@\w+([-.]\w+)*\.\w+([-.]\w+)*$/
        const isCheckEmail = reg.test(email)
        if (!email || !password || !confirmPassword){
            return res.status(400).json({
                status: 'ERROR',
                message: 'The input is required',
            });
        }
        if(!isCheckEmail){
            return res.status(400).json({
                status: 'ERROR',
                message: 'The input is email',
            });
        }
        if(password !== confirmPassword){
            return res.status(400).json({
                status: 'ERROR',
                message: 'The password must be equal to confirm password',
            });
        }
        
        const response = await UserService.createUser({ name, email, password, phone });
        return res.status(200).json(response);
    } catch (error) {
        console.error('Failed to create user:', error)
        return res.status(500).json({
            status: 'Error',
            message: 'Internal server error',
        })
    }
}

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body || {}
        const reg = /^\w+([-+.']\w+)*@\w+([-.]\w+)*\.\w+([-.]\w+)*$/
        const isCheckEmail = reg.test(email)
        if (!email || !password ){
            return res.status(400).json({
                status: 'Error',
                message: 'The input is required',
            })
        }
        else if (!isCheckEmail){
            return res.status(400).json({
                status: 'Error',
                message: 'The input is email',
            })
        }
        const response = await UserService.loginUser({ email, password })
        if (response.status !== 'OK') {
            return res.status(401).json(response)
        }
        const {refresh_token, ...newResponse} = response
        res.cookie('refresh_token', refresh_token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            path: '/api/user',
            maxAge: 30 * 24 * 60 * 60 * 1000,
        })
        return res.status(200).json(newResponse)
    } catch (error) {
        console.error('Failed to authenticate user:', error)
        return res.status(500).json({
            status: 'Error',
            message: 'Internal server error',
        })
    }
}

const updateUser = async (req, res) => {
    try {
        const userId = req.params.id
        const data = req.body || {}

        if (!userId){
            return res.status(200).json({
                status: 'Error',
                message: 'The user id is required'
            })
        }
        const response = await UserService.updateUser(
            userId,
            data,
            Boolean(req.authUser.isAdmin),
        )
        return res.status(200).json(response)
    } catch (error) {
        console.error('Failed to update user:', error)
        return res.status(500).json({
            status: 'Error',
            message: 'Internal server error',
        })
    }
}

const deleteUser = async (req, res) => {
    try {
        const userId = req.params.id
        if (!userId){
            return res.status(400).json({
                status: 'Error',
                message: 'The user id is required'
            })
        }
        const response = await UserService.deleteUser(userId)
        return res.status(200).json(response)
    } catch (error) {
        console.error('Failed to delete user:', error)
        return res.status(500).json({
            status: 'Error',
            message: 'Internal server error',
        })
    }
}

const deleteMany = async (req, res) => {
    try {
        const ids = req.body.ids
        if (!ids){
            return res.status(200).json({
                status: 'Error',
                message: 'The ids is required'
            })
        }
        const response = await UserService.deleteManyUsers(ids)
        return res.status(200).json(response)
    } catch (error) {
        console.error('Failed to delete users:', error)
        return res.status(500).json({
            status: 'Error',
            message: 'Internal server error',
        })
    }
}

const getAllUser = async (req, res) => {
    try {
        const response = await UserService.getAllUser()
        return res.status(200).json(response)
    } catch (error) {
        console.error('Failed to list users:', error)
        return res.status(500).json({
            status: 'Error',
            message: 'Internal server error',
        })
    }
}

const getDetailsUser = async (req, res) => {
    try {
        const userId = req.params.id
        if (!userId){
            return res.status(200).json({
                status: 'Error',
                message: 'The user id is required'
            })
        }
        const response = await UserService.getDetailsUser(userId)
        return res.status(200).json(response)
    } catch (error) {
        console.error('Failed to retrieve user:', error)
        return res.status(500).json({
            status: 'Error',
            message: 'Internal server error',
        })
    }
}

const refreshToken = async (req, res) => {
    try {
        const token = req.cookies?.refresh_token
        if (!token){
            return res.status(401).json({
                status: 'Error',
                message: 'The token is required'
            })
        }
        const response = await JWTService.refreshTokenJWTService(token)
        if (response.status !== 'OK') {
            return res.status(401).json(response)
        }
        return res.status(200).json(response)
    } catch (error) {
        console.error('Failed to refresh access token:', error)
        return res.status(500).json({
            status: 'Error',
            message: 'Internal server error',
        })
    }
}

const logoutUser = async (req, res) => {
    try {
        res.clearCookie('refresh_token', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            path: '/api/user',
        })
        return res.status(200).json({
            status: 'OK',
            message: 'Logout successfully'
        })
    } catch (error) {
        console.error('Failed to log out user:', error)
        return res.status(500).json({
            status: 'Error',
            message: 'Internal server error',
        })
    }
}


module.exports = {
    createUser,
    loginUser,
    updateUser,
    deleteUser,
    getAllUser,
    getDetailsUser,
    refreshToken,
    logoutUser,
    deleteMany
}