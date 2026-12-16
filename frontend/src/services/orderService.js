import axios from 'axios'
import adminApiClient from './apiClient'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const customerOrderClient = axios.create({
  baseURL: `${API_BASE_URL}/api/orders`,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

export async function getAdminOrders(params = {}) {
  return (await adminApiClient.get('/admin/orders', { params })).data
}

export async function getAdminOrder(orderId) {
  return (await adminApiClient.get(`/admin/orders/${orderId}`)).data
}

export async function updateOrderStatus(orderId, payload) {
  return (await adminApiClient.patch(`/admin/orders/${orderId}/status`, payload)).data
}

export async function cancelCustomerOrder(orderId, reason = '') {
  return (await customerOrderClient.patch(`/${encodeURIComponent(orderId)}/cancel`, { reason })).data
}

export async function markCustomerOrderReceived(orderId) {
  return (await customerOrderClient.patch(`/${encodeURIComponent(orderId)}/received`)).data
}

export async function createOrder(payload, idempotencyKey) {
  return (await customerOrderClient.post('/', payload, {
    headers: { 'Idempotency-Key': idempotencyKey },
  })).data
}

export async function fetchOrders() {
  return (await customerOrderClient.get('/')).data
}

export async function fetchOrder(orderId) {
  return (await customerOrderClient.get(`/${encodeURIComponent(orderId)}`)).data
}
