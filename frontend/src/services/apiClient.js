import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1'
const API_ROOT = API_BASE_URL.replace(/\/api\/v1\/?$/, '')

const createAuthenticatedApiClient = (baseURL) => {
  const client = axios.create({
    baseURL,
    headers: { 'Content-Type': 'application/json' },
  })

  client.interceptors.request.use((config) => {
    const token = window.sessionStorage.getItem('bloomify.accessToken')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  })

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        window.dispatchEvent(new Event('bloomify:unauthorized'))
      }
      return Promise.reject(error)
    },
  )

  return client
}

const apiClient = createAuthenticatedApiClient(API_BASE_URL)
export const unversionedApiClient = createAuthenticatedApiClient(`${API_ROOT}/api`)

export default apiClient
