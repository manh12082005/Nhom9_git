import apiClient from './apiClient'

export async function getAdminCategories(params = {}) {
  return (await apiClient.get('/admin/categories', { params })).data
}

export async function getActiveCategories() {
  return (await apiClient.get('/categories/active')).data
}

export async function getAdminCategory(categoryId) {
  return (await apiClient.get(`/admin/categories/${categoryId}`)).data
}

export async function createCategory(payload) {
  return (await apiClient.post('/admin/categories', payload)).data
}

export async function updateCategory(categoryId, payload) {
  return (await apiClient.put(`/admin/categories/${categoryId}`, payload)).data
}

export async function updateCategoryStatus(categoryId, status) {
  return (await apiClient.patch(`/admin/categories/${categoryId}/status`, { status })).data
}
