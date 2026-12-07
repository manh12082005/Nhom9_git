import apiClient from './apiClient'

export async function getCustomers(params = {}) {
  return (await apiClient.get('/admin/customers', { params })).data
}

export async function getCustomer(customerId) {
  return (await apiClient.get(`/admin/customers/${customerId}`)).data
}

export async function updateCustomerStatus(customerId, status) {
  return (await apiClient.patch(`/admin/customers/${customerId}/status`, { status })).data
}
