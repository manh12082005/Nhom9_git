import apiClient from './apiClient'

export async function getAdminOrders(params = {}) {
  return (await apiClient.get('/admin/orders', { params })).data
}

export async function getAdminOrder(orderId) {
  return (await apiClient.get(`/admin/orders/${orderId}`)).data
}

export async function updateOrderStatus(orderId, payload) {
  return (await apiClient.patch(`/admin/orders/${orderId}/status`, payload)).data
}

export async function cancelCustomerOrder(orderId, reason = '') {
  return (await apiClient.patch(`/orders/${orderId}/cancel`, { reason })).data
}
