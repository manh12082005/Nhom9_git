import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const authClient = axios.create({
  baseURL: `${API_BASE_URL}/api/auth`,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

export async function registerCustomer(payload) {
  return (await authClient.post('/register', payload)).data
}

export async function loginUser(credentials) {
  return (await authClient.post('/login', credentials)).data
}

export async function authenticateWithGoogle({ credential, password }) {
  const payload = password ? { credential, password } : { credential }
  return (await authClient.post('/google', payload)).data
}

export async function fetchCurrentUser() {
  return (await authClient.get('/me')).data
}

export async function logoutUser() {
  return (await authClient.post('/logout')).data
}
