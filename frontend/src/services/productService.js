import apiClient from './apiClient'

export async function getAdminProducts(params = {}) {
  return (await apiClient.get('/admin/products', { params })).data
}

export async function getAdminProduct(productId) {
  return (await apiClient.get(`/admin/products/${productId}`)).data
}

export async function createProduct(payload) {
  return (await apiClient.post('/admin/products', payload)).data
}

export async function updateProduct(productId, payload) {
  return (await apiClient.put(`/admin/products/${productId}`, payload)).data
}

export async function updateProductAvailability(productId, availability) {
  return (await apiClient.patch(`/admin/products/${productId}/availability`, { availability })).data
}

export async function getPublicProducts(params = {}) {
  return (await apiClient.get('/products', { params })).data
}

export async function getPublicProduct(productId) {
  return (await apiClient.get(`/products/${productId}`)).data
}
