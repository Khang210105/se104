import axios from 'axios'

const configuredBaseUrl = process.env.REACT_APP_API_URL || '/api'
const trimmedBaseUrl = configuredBaseUrl.replace(/\/+$/, '')
const baseURL = /\/api$/i.test(trimmedBaseUrl)
    ? trimmedBaseUrl
    : `${trimmedBaseUrl}/api`

const paramsSerializer = { indexes: null }

export const api = axios.create({ baseURL, paramsSerializer, withCredentials: true })
export const axiosJWT = axios.create({ baseURL, paramsSerializer, withCredentials: true })
