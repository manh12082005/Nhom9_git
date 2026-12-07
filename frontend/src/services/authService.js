import apiClient from './apiClient'

const TOKEN_KEY = 'bloomify.accessToken'
const USER_KEY = 'bloomify.user'

export async function login(credentials) {
  const response = (await apiClient.post('/auth/login', credentials)).data
  if (response.success && response.data?.token) {
    window.sessionStorage.setItem(TOKEN_KEY, response.data.token)
    window.sessionStorage.setItem(USER_KEY, JSON.stringify(response.data.user))
  }
  return response
}

export function getSessionUser() {
  try {
    return JSON.parse(window.sessionStorage.getItem(USER_KEY) || 'null')
  } catch {
    window.sessionStorage.removeItem(USER_KEY)
    window.sessionStorage.removeItem(TOKEN_KEY)
    return null
  }
}

export function logout() {
  window.sessionStorage.removeItem(TOKEN_KEY)
  window.sessionStorage.removeItem(USER_KEY)
}
