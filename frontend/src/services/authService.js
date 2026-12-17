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

export async function sendRegisterOtp(email) {
  return (
    await authClient.post('/register/send-otp', { email }, { timeout: 65000 })
  ).data
}

export async function verifyRegisterOtp({ email, otp }) {
  return (await authClient.post('/register/verify-otp', { email, otp })).data
}

export async function sendForgotPasswordOtp(email) {
  return (await authClient.post('/forgot-password/send-otp', { email })).data
}

export async function verifyForgotPasswordOtp({ email, otp }) {
  return (await authClient.post('/forgot-password/verify-otp', { email, otp })).data
}

export async function resetPasswordWithOtp({ email, resetToken, newPassword }) {
  return (
    await authClient.post('/forgot-password/reset', {
      email,
      resetToken,
      newPassword,
    })
  ).data
}

export async function loginUser(credentials) {
  return (await authClient.post('/login', credentials)).data
}

export async function authenticateWithGoogle({ credential, mode = 'login' }) {
  return (await authClient.post('/google', { credential, mode })).data
}

export async function fetchCurrentUser() {
  return (await authClient.get('/me')).data
}

export async function logoutUser() {
  return (await authClient.post('/logout')).data
}
