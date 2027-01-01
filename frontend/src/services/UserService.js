import { api, axiosJWT } from './api'
export { axiosJWT }

export const loginUser = async (data) => {
    const res = await api.post('/user/sign-in', data)
    return res.data
}

export const signupUser = async (data) => {
    const res = await api.post('/user/sign-up', data)
    return res.data
}

export const getDetailsUser = async (id, access_token) => {
    const res = await axiosJWT.get(`/user/get-details/${id}`, {
        headers: {
            token: `Bearer ${access_token}`,
        }
    })
    return res.data
}

export const getAllUser = async (access_token) => {
    const res = await axiosJWT.get('/user/getAll', {
        headers: {
            token: `Bearer ${access_token}`,
        }
    })
    return res.data
}

export const deleteUser = async (id, access_token) => {
    const res = await axiosJWT.delete(`/user/delete-user/${id}`, {
        headers: {
            token: `Bearer ${access_token}`,
        }
    })
    return res.data
}

export const refreshToken = async () => {
    const res = await api.post('/user/refresh-token', null, { withCredentials: true })
    return res.data
}

export const logoutUser = async () => {
    const res = await api.post('/user/log-out')
    return res.data
}

export const updateUser = async (id, access_token, data) => {
    const res = await axiosJWT.put(`/user/update-user/${id}`, data, {
        headers: {
            token: `Bearer ${access_token}`,
        }
    })
    return res.data
}

export const deleteManyUser = async (data, access_token) => {
    const res = await axiosJWT.post('/user/delete-many', data, {
        headers: {
            token: `Bearer ${access_token}`,
        }
    })
    return res.data
}